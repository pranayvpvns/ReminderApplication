async function addReminder() {
    const m = document.getElementById("message").value,
        t = document.getElementById("time").value,
        u = document.getElementById("user_id").value,
        e = document.getElementById("email").value;
    if (!m || !t || !u || !e) {
        alert("Fill all fields!");
        return;
    }
    await fetch("/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: m, time: t, user_id: u, email: e })
    });
    loadReminders();
}
async function loadReminders() {
    const u = document.getElementById("user_id").value;
    if (!u) return;
    const r = await fetch(`/reminders/${u}`),
        j = await r.json(),
        l = document.getElementById("reminderList");
    l.innerHTML = "";
    j.forEach(rem => {
        const li = document.createElement("li");
        li.textContent = `${rem.message} at ${new Date(rem.time).toLocaleString()}`;
        const b = document.createElement("button"); b.textContent = "❌";
        b.onclick = async () => { await fetch(`/delete/${rem.id}`, { method: "DELETE" }); loadReminders(); };
        li.appendChild(b);
        l.appendChild(li);
    });
}
setInterval(() => {
    const n = new Date().toISOString().slice(0, 16),
    u = document.getElementById("user_id").value;
    if (!u) return; fetch(`/reminders/${u}`).then(r => r.json()).then(j => {
        j.forEach(rem => {
            if (rem.time.slice(0, 16) === n && rem.status !== "done") {
                alert(`⏰ Reminder: ${rem.message}`);
                document.getElementById("alarmSound").play();
            }
        });
    });
}, 60000);
document.getElementById("user_id").addEventListener("change", loadReminders);
loadReminders();