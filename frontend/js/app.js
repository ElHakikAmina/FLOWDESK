
const API_URL = '../backend/api/demandes.php';

const pages = ['dashboard', 'requests', 'create'];

const $ = id => document.getElementById(id);


// PAGE D'ACCUEIL -> DASHBOARD

$('start-button').addEventListener('click', () => {
    $('welcome-page').classList.add('hidden');
    $('app-shell').classList.remove('hidden');
    showPage('dashboard');
});


// ALERTES

function showAlert(message, type = 'success') {
    const alert = $('alert');

    alert.textContent = message;
    alert.className = `alert ${type}`;

    clearTimeout(showAlert.timer);

    showAlert.timer = setTimeout(() => {
        alert.classList.add('hidden');
    }, 4500);
}


// NAVIGATION

function showPage(page) {
    pages.forEach(name => {
        $(`${name}-page`).classList.toggle('hidden', name !== page);
    });

    document.querySelectorAll('.nav-link').forEach(button => {
        button.classList.toggle(
            'active',
            button.dataset.page === page
        );
    });

    $('page-title').textContent =
        page === 'dashboard' ? 'Dashboard' :
        page === 'requests' ? 'All Requests' :
        'Create Request';

    if (page !== 'create') {
        loadRequests();
    }
}


// API PHP

async function apiRequest(url = API_URL, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        }
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error('Réponse serveur invalide. Vérifiez le fichier PHP.');
    }

    if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Erreur serveur.');
    }

    return result;
}


// PROTECTION AFFICHAGE HTML

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }[char]));
}


// CREATION DES LIGNES

function rowHtml(item, withActions = false) {
    const nextStatus = {
        'Nouveau': 'En cours',
        'En cours': 'Résolu',
        'Résolu': null
    };

    const next = nextStatus[item.statut];

    const actions = withActions ? `
        <td>
            ${next ? `
                <button class="action-btn"
                    data-action="status"
                    data-id="${escapeHtml(item.id)}"
                    data-next="${escapeHtml(next)}">
                    ${escapeHtml(next)}
                </button>
            ` : ''}

            <button class="action-btn"
                data-action="delete"
                data-id="${escapeHtml(item.id)}">
                Delete
            </button>
        </td>
    ` : '';

    return `
        <tr>
            <td>#${escapeHtml(item.id)}</td>
            <td><strong>${escapeHtml(item.titre)}</strong></td>
            <td>${escapeHtml(item.demandeur)}</td>
            <td>${escapeHtml(item.categorie)}</td>
            <td>${escapeHtml(item.priorite)}</td>
            <td><span class="status-badge">${escapeHtml(item.statut)}</span></td>
            <td>${escapeHtml(item.date_creation || '—')}</td>
            ${actions}
        </tr>
    `;
}


// CHARGER LES DEMANDES DEPUIS MYSQL

async function loadRequests() {
    try {
        const params = new URLSearchParams();

        const search = $('search-input').value.trim();
        const status = $('status-filter').value;

        if (search) params.set('search', search);
        if (status) params.set('status', status);

        const result = await apiRequest(
            `${API_URL}?${params.toString()}`
        );

        const requests = result.data || [];

        // Statistiques

        $('stat-total').textContent = requests.length;

        $('stat-new').textContent =
            requests.filter(r => r.statut === 'Nouveau').length;

        $('stat-progress').textContent =
            requests.filter(r => r.statut === 'En cours').length;

        $('stat-resolved').textContent =
            requests.filter(r => r.statut === 'Résolu').length;


        // Recent Requests

        $('recent-table').innerHTML = requests.length
            ? requests.slice(0, 5).map(r => rowHtml(r)).join('')
            : '<tr><td colspan="7" class="empty">No requests found.</td></tr>';


        // All Requests

        $('requests-table').innerHTML = requests.length
            ? requests.map(r => rowHtml(r, true)).join('')
            : '<tr><td colspan="8" class="empty">No requests found.</td></tr>';

    } catch (error) {
        showAlert(error.message, 'error');
    }
}


// CREER UNE DEMANDE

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
        showAlert('Le titre doit contenir entre 5 et 100 caractères.', 'error');
        return;
    }

    if (data.demandeur.length < 2 || data.demandeur.length > 60) {
        showAlert('Le nom doit contenir entre 2 et 60 caractères.', 'error');
        return;
    }

    if (!['IT', 'RH', 'Autre'].includes(data.categorie)) {
        showAlert('Veuillez choisir une catégorie valide.', 'error');
        return;
    }

    if (!['Basse', 'Normale', 'Haute'].includes(data.priorite)) {
        showAlert('Veuillez choisir une priorité valide.', 'error');
        return;
    }

    if (data.description.length < 20) {
        showAlert('La description doit contenir au moins 20 caractères.', 'error');
        return;
    }

    const button = $('submit-button');

    button.disabled = true;
    button.textContent = 'Submitting...';

    try {
        const result = await apiRequest(API_URL, {
            method: 'POST',
            body: JSON.stringify(data)
        });

        $('request-form').reset();
        $('priorite').value = 'Normale';

        showPage('dashboard');

        showAlert(
            `${result.message} ID: ${result.id}`,
            'success'
        );

    } catch (error) {
        showAlert(error.message, 'error');

    } finally {
        button.disabled = false;
        button.textContent = 'Submit Request →';
    }
});


// BOUTONS NAVIGATION / DELETE / UPDATE

document.addEventListener('click', async event => {
    const nav = event.target.closest('[data-page]');
    const go = event.target.closest('[data-go]');
    const action = event.target.closest('[data-action]');

    if (nav) {
        showPage(nav.dataset.page);
        return;
    }

    if (go) {
        showPage(go.dataset.go);
        return;
    }

    if (!action) return;

    const id = action.dataset.id;

    try {
        if (action.dataset.action === 'delete') {
            if (!confirm('Voulez-vous supprimer cette demande ?')) {
                return;
            }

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


// RECHERCHE ET FILTRE

$('search-input').addEventListener('input', loadRequests);
$('status-filter').addEventListener('change', loadRequests);


// DATE

$('today-label').textContent = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
});
