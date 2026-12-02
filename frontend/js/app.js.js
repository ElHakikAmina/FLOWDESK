
// =====================================
// FLOWDESK - FRONTEND JAVASCRIPT
// =====================================

// Load requests from browser storage
let requests = JSON.parse(
    localStorage.getItem("flowdesk_requests") || "[]"
);

// Save requests
function saveRequests() {
    localStorage.setItem(
        "flowdesk_requests",
        JSON.stringify(requests)
    );
}

// Prevent HTML injection in displayed data
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// =====================================
// NAVIGATION
// =====================================

function showPage(page) {

    document.querySelectorAll(".page").forEach(section => {
        section.classList.add("hidden");
    });

    document.getElementById(page + "-page")
        .classList.remove("hidden");

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.remove("active");
    });

    const activeLink = document.querySelector(
        `[data-page="${page}"]`
    );

    if (activeLink) {
        activeLink.classList.add("active");
    }

    const titles = {
        dashboard: "Dashboard",
        requests: "All Requests",
        create: "Create Request"
    };

    document.getElementById("page-title").textContent =
        titles[page];

    if (page === "create") {
        document.getElementById("request-form").reset();
    }

    renderRequests();
}

// Sidebar navigation
document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", function(event) {
        event.preventDefault();
        showPage(this.dataset.page);
    });

});

// =====================================
// CREATE REQUEST
// =====================================

document.getElementById("request-form")
    .addEventListener("submit", function(event) {

    event.preventDefault();

    const title = document.getElementById("title").value.trim();
    const requester = document.getElementById("requester").value.trim();
    const category = document.getElementById("category").value;
    const priority = document.getElementById("priority").value;
    const description = document.getElementById("description").value.trim();

    // Frontend validation
    if (title.length < 5 || title.length > 100) {
        alert("Title must contain between 5 and 100 characters.");
        return;
    }

    if (requester.length < 2 || requester.length > 60) {
        alert("Requester name must contain between 2 and 60 characters.");
        return;
    }

    if (description.length < 20) {
        alert("Description must contain at least 20 characters.");
        return;
    }

    if (!category || !priority) {
        alert("Please select a category and priority.");
        return;
    }

    // Create request object
    const newRequest = {
        id: Date.now(),
        title: title,
        requester: requester,
        category: category,
        priority: priority,
        description: description,
        status: "New",
        date: new Date().toISOString()
    };

    requests.unshift(newRequest);

    saveRequests();
    renderRequests();

    alert("Request created successfully!");

    showPage("requests");
});

// =====================================
// STATUS AND PRIORITY BADGES
// =====================================

function getStatusBadge(status) {

    const classes = {
        "New": "status-new",
        "In Progress": "status-progress",
        "Resolved": "status-resolved"
    };

    return `<span class="badge ${classes[status]}">
        ${escapeHTML(status)}
    </span>`;
}

function getPriorityBadge(priority) {

    const classes = {
        "Low": "priority-low",
        "Normal": "priority-normal",
        "High": "priority-high"
    };

    return `<span class="badge ${classes[priority]}">
        ${escapeHTML(priority)}
    </span>`;
}

// =====================================
// DISPLAY REQUESTS
// =====================================

function renderRequests() {

    const table = document.getElementById("requests-table");
    const recentTable = document.getElementById("recent-table");

    const searchInput = document.getElementById("search-input");
    const statusFilter = document.getElementById("status-filter");

    const search = searchInput.value.toLowerCase();
    const status = statusFilter.value;

    // Search and filter
    const filteredRequests = requests.filter(request => {

        const matchesSearch =
            request.title.toLowerCase().includes(search) ||
            request.requester.toLowerCase().includes(search);

        const matchesStatus =
            status === "" || request.status === status;

        return matchesSearch && matchesStatus;
    });

    // All requests table
    if (filteredRequests.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="8" class="empty-message">
                    No requests found.
                </td>
            </tr>
        `;

    } else {

        table.innerHTML = filteredRequests.map(request => `
            <tr>
                <td>#${escapeHTML(request.id)}</td>
                <td>${escapeHTML(request.title)}</td>
                <td>${escapeHTML(request.requester)}</td>
                <td>${escapeHTML(request.category)}</td>
                <td>${getPriorityBadge(request.priority)}</td>
                <td>${getStatusBadge(request.status)}</td>
                <td>${new Date(request.date).toLocaleDateString()}</td>
                <td>
                    <button class="action-btn edit-btn"
                        onclick="editRequest(${request.id})">
                        Edit
                    </button>

                    <button class="action-btn delete-btn"
                        onclick="deleteRequest(${request.id})">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");

    }

    // Recent requests table
    const recentRequests = requests.slice(0, 5);

    if (recentRequests.length === 0) {

        recentTable.innerHTML = `
            <tr>
                <td colspan="6" class="empty-message">
                    No requests available.
                </td>
            </tr>
        `;

    } else {

        recentTable.innerHTML = recentRequests.map(request => `
            <tr>
                <td>#${escapeHTML(request.id)}</td>
                <td>${escapeHTML(request.title)}</td>
                <td>${escapeHTML(request.requester)}</td>
                <td>${escapeHTML(request.category)}</td>
                <td>${getPriorityBadge(request.priority)}</td>
                <td>${getStatusBadge(request.status)}</td>
            </tr>
        `).join("");

    }

    updateStatistics();
}

// =====================================
// DASHBOARD STATISTICS
// =====================================

function updateStatistics() {

    document.getElementById("total-count").textContent =
        requests.length;

    document.getElementById("new-count").textContent =
        requests.filter(r => r.status === "New").length;

    document.getElementById("progress-count").textContent =
        requests.filter(r => r.status === "In Progress").length;

    document.getElementById("resolved-count").textContent =
        requests.filter(r => r.status === "Resolved").length;
}

// =====================================
// EDIT REQUEST
// =====================================

function editRequest(id) {

    const request = requests.find(r => r.id === id);

    if (!request) return;

    // Change priority
    const newPriority = prompt(
        "Enter new priority: Low, Normal or High",
        request.priority
    );

    if (newPriority === null) return;

    const priority = newPriority.trim().toLowerCase();

    const priorityMap = {
        low: "Low",
        normal: "Normal",
        high: "High"
    };

    if (!priorityMap[priority]) {
        alert("Invalid priority.");
        return;
    }

    request.priority = priorityMap[priority];

    // Change status according to lifecycle
    if (request.status !== "Resolved") {

        const nextStatus = request.status === "New"
            ? "In Progress"
            : "Resolved";

        const confirmStatus = confirm(
            `Do you want to change status to ${nextStatus}?`
        );

        if (confirmStatus) {
            request.status = nextStatus;
        }
    }

    saveRequests();
    renderRequests();

    alert("Request updated successfully!");
}

// =====================================
// DELETE REQUEST
// =====================================

function deleteRequest(id) {

    const confirmation = confirm(
        "Are you sure you want to delete this request?"
    );

    if (!confirmation) return;

    requests = requests.filter(request => request.id !== id);

    saveRequests();
    renderRequests();

    alert("Request deleted successfully!");
}

// =====================================
// SEARCH AND FILTER EVENTS
// =====================================

document.getElementById("search-input")
    .addEventListener("input", renderRequests);

document.getElementById("status-filter")
    .addEventListener("change", renderRequests);

// =====================================
// INITIALIZATION
// =====================================

renderRequests();
showPage("dashboard");
