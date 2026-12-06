const API_URL = "http://127.0.0.1:8000";

let allInvoices = [];
let activeFilter = "All";

const form = document.getElementById("invoice-form");
const messageEl = document.getElementById("form-message");
const tableBody = document.getElementById("invoice-table-body");
const paidTotalEl = document.getElementById("paid-total");
const pendingTotalEl = document.getElementById("pending-total");
const overdueCountEl = document.getElementById("overdue-count");
const filterButttons = document.querySelectorAll(".filter-btn");

function formatMoney(value) {
    return `₹${Number(value).toFixed(2)}`;
}

function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = String(text);
    return div.innerHTML;
}

function updateStats(invoices) {
    let paidSum = 0;
    let pendingSum = 0;
    let overdueCount = 0;

    for (const inv of invoices) {
        const amount = Number(inv.amount) || 0;
        if (inv.status === "Paid") paidSum += amount;
        if (inv.status === "Pending") pendingSum += amount;
        if (inv.status === "Overdue") overdueCount += 1;
    }
    paidTotalEl.textContent = formatMoney(paidSum);
    pendingTotalEl.textContent = formatMoney(pendingSum);
    overdueCountEl.textContent = String(overdueCount);
}

function renderTable() {
    const filtered = activeFilter === "All" ? allInvoices : allInvoices.filter((inv) => inv.status === activeFilter);
    if (filtered.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" class="empty-row">No invoices match this filter.</td></tr>`;
        return;
    }
    tableBody.innerHTML = filtered.map((inv) => {
        const nextStatus = inv.status === "Paid" ? "Pending" : "Paid";
        return `
        <tr>
             <td>${escapeHTML(inv.client_name)}</td>
             <td>${escapeHTML(inv.project_title)}</td>
             <td>${escapeHTML(inv.amount)}</td>
             <td>${escapeHTML(inv.due_date)}</td>
             <td><span class="badge badge-${escapeHTML(inv.status)}">${escapeHTML(inv.status)}</span></td>
             <td>
                 <div class="action-group">
                     <button type="button" class="btn-sm" data-action="toggle" data-id="${inv.id}" data-next="${nextStatus}">Mark ${nextStatus}</button>
                     <button type="button" class="btn-sm btn-danger" data-action="delete" data-id="${inv.id}">Delete</button>
                 </div>
             </td>      
        </tr>
         `;
    })
    .join("");
}
async function loadInvoices() {
    try {
        const response = await fetch(`${API_URL}/invoices`);
        if (!response.ok) throw new Error("Failed to load invoices");
        allInvoices = await response.json();
        updateStats(allInvoices);
        renderTable();
    } catch (err) {
        console.error("loadInvoices error:",err);
        tableBody.innerHTML = `<tr><td colspans="6" class="empty-row">Error loading/rendering: ${escapeHTML(err.message)}</td><tr>`;
    }    
}
form.addEventListener("submit", async (event) => {
    event.preventDefault();
    messageEl.textContent = "";
    
    const payload = {
        client_name: document.getElementById("client-name").value.trim(),
        project_title: document.getElementById("project-title").value.trim(),
        amount: document.getElementById("amount").value,
        due_date: document.getElementById("due-date").value,
        status: document.getElementById("status").value,
    };
    try {
        const response = await fetch(`${API_URL}/invoices`,{
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body:JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(()=>({}));
            throw new Error(errorData.detail || "Could Not Save Invoice");
        }
        form.reset();
        messageEl.textContent = "Invoices Saved To SQLite.";
        await loadInvoices();
    } catch (err) {
        messageEl.textContent = err.message;
    }
});
filterButttons.forEach((btn) => {
    btn.addEventListener("click",() => {
        filterButttons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeFilter = btn.dataset.filter;
        renderTable();
    });
});

tableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "toggle") {
        await fetch(`${API_URL}/invoices/${id}`, {
            method: "PATCH",
            headers: {"Content-Type": "Application/json"},
            body: JSON.stringify({status: button.dataset.next }),
            });
            await loadInvoices();
    }
    if (action === "delete") {
        await fetch(`${API_URL}/invoices/${id}`, {
            method: "DELETE"
        });
        await loadInvoices();
    }
});

loadInvoices();