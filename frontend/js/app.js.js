
const API_URL = '../backend/api/demandes.php';

const pages = ['dashboard', 'requests', 'create'];

const $ = id => document.getElementById(id);

function showAlert(message, type = 'success') {
    const alert = $('alert');
    alert.textContent = message;
    alert.className = `alert ${type}`;

    setTimeout(() => alert.classList.add('hidden'), 4000);
}

function showPage(page) {
    pages.forEach(name => {
        $(`${name}-page`).classList.toggle('hidden', name !== page);
    });

    document.querySelectorAll('.nav-link').forEach(button => {
        button.classList.toggle('active', button.dataset.page === page);
    });

    $('page-title').textContent =
        page === 'dashboard' ? 'Dashboard' :
        page === 'requests' ? 'All Requests' : 'Create Request';

    if (page !== 'create') loadRequests();
}

async function apiRequest(url = API_URL, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    const result = await response.json();

    if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Server error');
    }

    return result;
}

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }[char]));
}

function rowHtml(item, actions = false) {
    const nextStatus = {
        'Nouveau': 'En cours',
        'En cours': 'Résolu',
        'Résolu': null
    };

    const next = nextStatus[item.statut];

    return `
        <tr>
            <td>${escapeHtml(item.id)}</td>
            <td>${escapeHtml(item.titre)}</td>
            <td>${escapeHtml(item.demandeur)}</td>
            <td>${escapeHtml(item.categorie)}</td>
            <td>${escapeHtml(item.priorite)}</td>
            <td>${escapeHtml(item.statut)}</td>
            <td>${escapeHtml(item.date_creation)}</td>
            ${actions ? `<td>
                ${next ? `<button class="action-btn"
                    data-action="status"
                    data-id="${item.id}"
                    data-next="${escapeHtml(next)}">${escapeHtml(next)}</button>` : ''}
                <button class="action-btn"
                    data-action="delete"
                    data-id="${item.id}">Delete</button>
            </td>` : ''}
        </tr>
    `;
}

async function loadRequests() {
    try {
        const params = new URLSearchParams();

        const search = $('search-input')?.value.trim() || '';
        const status = $('status-filter')?.value || '';

        if (search) params.set('search', search);
        if (status) params.set('status', status);

        const result = await apiRequest(`${API_URL}?${params}`);
        const requests = result.data;

        $('stat-total').textContent = requests.length;
        $('stat-new').textContent =
            requests.filter(r => r.statut === 'Nouveau').length;
        $('stat-progress').textContent =
            requests.filter(r => r.statut === 'En cours').length;
        $('stat-resolved').textContent =
            requests.filter(r => r.statut === 'Résolu').length;

        $('recent-table').innerHTML = requests.length
            ? requests.slice(0, 5).map(r => rowHtml(r)).join('')
            : '<tr><td colspan="7">No requests found.</td></tr>';

        $('requests-table').innerHTML = requests.length
            ? requests.map(r => rowHtml(r, true)).join('')
            : '<tr><td colspan="8">No requests found.</td></tr>';

    } catch (error) {
        showAlert(error.message, 'error');
    }
}

// Create
$('request-form').addEventListener('submit', async event => {
    event.preventDefault();

    const data = {
        titre: $('titre').value.trim(),
        demandeur: $('demandeur').value.trim(),
        categorie: $('categorie').value,
        priorite: $('priorite').value,
        description: $('description').value.trim()
    };

    if (data.titre.length < 5 || data.titre.length > 100) {
        return showAlert('Title must contain 5 to 100 characters.', 'error');
    }

    if (data.demandeur.length < 2 || data.demandeur.length > 60) {
        return showAlert('Requester must contain 2 to 60 characters.', 'error');
    }

    if (data.description.length < 20) {
        return showAlert('Description must contain at least 20 characters.', 'error');
    }

    try {
        const result = await apiRequest(API_URL, {
            method: 'POST',
            body: JSON.stringify(data)
        });

        $('request-form').reset();
        $('priorite').value = 'Normale';

        showPage('dashboard');
        showAlert(`${result.message} ID: ${result.id}`);

    } catch (error) {
        showAlert(error.message, 'error');
    }
});

// Navigation and actions
document.addEventListener('click', async event => {
    const nav = event.target.closest('[data-page]');
    const go = event.target.closest('[data-go]');
    const action = event.target.closest('[data-action]');

    if (nav) return showPage(nav.dataset.page);
    if (go) return showPage(go.dataset.go);
    if (!action) return;

    try {
        const id = action.dataset.id;

        if (action.dataset.action === 'delete') {
            if (!confirm('Delete this request?')) return;

            const result = await apiRequest(
                `${API_URL}?id=${encodeURIComponent(id)}`,
                { method: 'DELETE' }
            );

            showAlert(result.message);
            await loadRequests();
        }

        if (action.dataset.action === 'status') {
            const result = await apiRequest(
                `${API_URL}?id=${encodeURIComponent(id)}`,
                {
                    method: 'PATCH',
                    body: JSON.stringify({
                        statut: action.dataset.next
                    })
                }
            );

            showAlert(result.message);
            await loadRequests();
        }

    } catch (error) {
        showAlert(error.message, 'error');
    }
});

$('search-input').addEventListener('input', loadRequests);
$('status-filter').addEventListener('change', loadRequests);

$('today-label').textContent = new Date().toLocaleDateString('fr-FR');

showPage('dashboard');
