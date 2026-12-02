
<?php

header('Content-Type: application/json; charset=UTF-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../services/DemandeService.php';

function respond($code, $data) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $database = new Database();
    $db = $database->connect();

    $service = new DemandeService($db);
    $method = $_SERVER['REQUEST_METHOD'];

    $id = null;

    if (isset($_GET['id'])) {
        $id = filter_var($_GET['id'], FILTER_VALIDATE_INT);

        if (!$id || $id < 1) {
            throw new InvalidArgumentException('ID invalide.');
        }
    }

    if ($method === 'GET') {
        $data = $service->getAll(
            trim($_GET['search'] ?? ''),
            trim($_GET['status'] ?? '')
        );

        respond(200, [
            'success' => true,
            'data' => $data
        ]);
    }

    $raw = file_get_contents('php://input');
    $data = $raw !== '' ? json_decode($raw, true) : [];

    if (!is_array($data)) {
        throw new InvalidArgumentException('JSON invalide.');
    }

    if ($method === 'POST') {
        respond(201, [
            'success' => true
        ] + $service->create($data));
    }

    if ($method === 'PATCH') {
        if (!$id) {
            throw new InvalidArgumentException('ID requis.');
        }

        respond(200, [
            'success' => true
        ] + $service->update($id, $data));
    }

    if ($method === 'DELETE') {
        if (!$id) {
            throw new InvalidArgumentException('ID requis.');
        }

        respond(200, [
            'success' => true
        ] + $service->delete($id));
    }

    header('Allow: GET, POST, PATCH, DELETE');

    respond(405, [
        'success' => false,
        'message' => 'Méthode non autorisée.'
    ]);

} catch (InvalidArgumentException $e) {
    respond(400, [
        'success' => false,
        'message' => $e->getMessage()
    ]);

} catch (OutOfBoundsException $e) {
    respond(404, [
        'success' => false,
        'message' => $e->getMessage()
    ]);

} catch (Throwable $e) {
    error_log($e->getMessage());

    respond(500, [
        'success' => false,
        'message' => 'Erreur serveur. Vérifiez la base de données.'
    ]);
}
