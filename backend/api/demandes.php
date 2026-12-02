
<?php

header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/../services/demandeService.php";

// JSON response helper
function response($status, $data) {
    http_response_code($status);
    echo json_encode(
        $data,
        JSON_UNESCAPED_UNICODE
    );
    exit;
}

try {

    // Database connection
    $database = new Database();
    $db = $database->connect();

    // Service initialization
    $service = new DemandeService($db);

    // HTTP method
    $method = $_SERVER["REQUEST_METHOD"];

    // Request ID
    $id = isset($_GET["id"])
        ? filter_var($_GET["id"], FILTER_VALIDATE_INT)
        : null;

    if (isset($_GET["id"]) && (!$id || $id < 1)) {
        throw new InvalidArgumentException("Invalid request ID.");
    }

    // Read JSON body
    $rawInput = file_get_contents("php://input");
    $data = [];

    if ($rawInput !== "") {

        $data = json_decode($rawInput, true);

        if (!is_array($data)) {
            throw new InvalidArgumentException(
                "Invalid JSON request body."
            );
        }
    }

    // =====================================
    // GET: LIST AND FILTER REQUESTS
    // =====================================

    if ($method === "GET") {

        $search = $_GET["search"] ?? "";
        $status = $_GET["status"] ?? "";

        $validStatuses = [
            "Nouveau",
            "En cours",
            "Résolu"
        ];

        if (
            $status !== "" &&
            !in_array($status, $validStatuses, true)
        ) {
            throw new InvalidArgumentException(
                "Invalid status filter."
            );
        }

        $requests = $service->getAll($search, $status);

        response(200, [
            "success" => true,
            "data" => $requests
        ]);
    }

    // =====================================
    // POST: CREATE REQUEST
    // =====================================

    elseif ($method === "POST") {

        $result = $service->create($data);

        response(201, [
            "success" => true,
            "data" => $result
        ]);
    }

    // =====================================
    // PATCH: UPDATE REQUEST
    // =====================================

    elseif ($method === "PATCH") {

        if (!$id) {
            throw new InvalidArgumentException(
                "Request ID is required."
            );
        }

        $result = $service->update($id, $data);

        response(200, [
            "success" => true,
            "data" => $result
        ]);
    }

    // =====================================
    // DELETE: DELETE REQUEST
    // =====================================

    elseif ($method === "DELETE") {

        if (!$id) {
            throw new InvalidArgumentException(
                "Request ID is required."
            );
        }

        $result = $service->delete($id);

        response(200, [
            "success" => true,
            "data" => $result
        ]);
    }

    else {

        header("Allow: GET, POST, PATCH, DELETE");

        response(405, [
            "success" => false,
            "message" => "HTTP method not allowed."
        ]);
    }

} catch (InvalidArgumentException $e) {

    response(400, [
        "success" => false,
        "message" => $e->getMessage()
    ]);

} catch (OutOfBoundsException $e) {

    response(404, [
        "success" => false,
        "message" => $e->getMessage()
    ]);

} catch (Throwable $e) {

    error_log($e->getMessage());

    response(500, [
        "success" => false,
        "message" => "An internal server error occurred."
    ]);
}
