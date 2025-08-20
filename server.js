const express = require("express");
const mysql = require("mysql");
const cors = require("cors");
const nodemailer = require("nodemailer");
const cron = require("node-cron");


const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static("public"));

// MySQL connection
const db = mysql.createConnection({
  host: "localhost",
  user: "MYSQL_USERNAME",
  password: "MYSQL_PASSWORD", // change this if your MySQL password is different
  database: "DATABASE_NAME",
});

db.connect((err) => {
  if (err) {
    console.error("❌ MySQL connection failed:", err);
    process.exit(1); // stop server if DB fails
  }
  console.log("✅ MySQL Connected...");
});

// Email setup (replace with your Gmail + App Password)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "YOUR_EMAIL",         // 🔁 your Gmail
    pass: "YOUR_PASSWORD", // 🔁 16-char App Password , You can get it from google mail , 
    // Enable 2-Step Verification > Access App Passwords > Select App and Device > Copy and use the password!!!
  },
});

// Add a new reminder
app.post("/add", (req, res) => {
  const { message, time, user_id, email } = req.body;

  console.log("📥 Incoming reminder:", { message, time, user_id, email});
  console.log("📥 Incoming reminder:", { message, time, user_id, email});

  if (!message || !time || !user_id || !email) {
    return res.status(400).send("❗ Missing fields in request body");
  }

  const sql = `INSERT INTO reminders (message, time, user_id, email)
               VALUES (?, ?, ?, ?)`;

  db.query(sql, [message, time, user_id, email], (err) => {
    if (err) {
      console.error("❌ Error in /add:", err);
      return res.status(500).send("Server error: " + err.message);
    }
    res.send("✅ Reminder added");
  });
});

// Get all reminders for a user
app.get("/reminders/:user_id", (req, res) => {
  db.query("SELECT * FROM reminders WHERE user_id = ?", [req.params.user_id], (err, results) => {
    if (err) {
      console.error("❌ Error in /reminders:", err);
      return res.status(500).send("Server error: " + err.message);
    }
    res.json(results);
  });
});

// Delete a reminder
app.delete("/delete/:id", (req, res) => {
  db.query("DELETE FROM reminders WHERE id = ?", [req.params.id], (err) => {
    if (err) {
      console.error("❌ Error in /delete:", err);
      return res.status(500).send("Server error: " + err.message);
    }
    res.send("🗑️ Reminder deleted");
  });
});

// CRON: check reminders every minute
cron.schedule("* * * * *", () => {
  const now = new Date().toISOString().slice(0, 16); // "YYYY-MM-DDTHH:MM"

  db.query("SELECT * FROM reminders WHERE status IS NULL OR status != 'done'", (err, reminders) => {
    if (err) return console.error("❌ Cron DB error:", err);

    reminders.forEach((reminder) => {
      const reminderTime = reminder.time.toISOString().slice(0, 16);

      if (reminderTime === now) {
        // Send Email
        if (reminder.email) {
          transporter.sendMail({
            from: "YOUR_MAIL",
            to: reminder.email,
            subject: "⏰ Reminder Alert",
            text: `Don't forget: ${reminder.message}`,
          }, (error, info) => {
            if (error) console.error("❌ Email error:", error);
            else console.log("📧 Email sent:", info.response);
          });
        }

        // Mark reminder as done
        db.query("UPDATE reminders SET status = 'done', completed_at = ? WHERE id = ?",
          [new Date(), reminder.id]);
      }
    });
  });
});

app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
});
