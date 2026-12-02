
<?php

class DemandeService {

    private $db;

    public function __construct($database) {
        $this->db = $database;
    }

    // =====================================
    // GET ALL REQUESTS
    // =====================================

    public function getAll($search = "", $status = "") {

        $sql = "SELECT * FROM demandes WHERE 1=1";
        $params = [];

        if ($search !== "") {

            $sql .= " AND (titre LIKE :search
                      OR demandeur LIKE :search)";

            $params["search"] = "%" . $search . "%";
        }

        if ($status !== "") {

            $sql .= " AND statut = :status";
            $params["status"] = $status;
        }

        $sql .= " ORDER BY date_creation DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchAll();
    }

    // =====================================
    // CREATE REQUEST
    // =====================================

    public function create($data) {

        $title = trim($data["titre"] ?? "");
        $requester = trim($data["demandeur"] ?? "");
        $category = $data["categorie"] ?? "";
        $priority = $data["priorite"] ?? "";
        $description = trim($data["description"] ?? "");

        // Validate title
        if (mb_strlen($title) < 5 ||
            mb_strlen($title) > 100) {

            throw new InvalidArgumentException(
                "Title must contain between 5 and 100 characters."
            );
        }

        // Validate requester
        if (mb_strlen($requester) < 2 ||
            mb_strlen($requester) > 60) {

            throw new InvalidArgumentException(
                "Requester must contain between 2 and 60 characters."
            );
        }

        // Validate category
        if (!in_array($category, ["IT", "RH", "Autre"], true)) {

            throw new InvalidArgumentException(
                "Invalid category."
            );
        }

        // Validate priority
        if (!in_array($priority, ["Basse", "Normale", "Haute"], true)) {

            throw new InvalidArgumentException(
                "Invalid priority."
            );
        }

        // Validate description
        if (mb_strlen($description) < 20) {

            throw new InvalidArgumentException(
                "Description must contain at least 20 characters."
            );
        }

        $sql = "INSERT INTO demandes
                (titre, demandeur, categorie,
                 priorite, description)

                VALUES
                (:titre, :demandeur, :categorie,
                 :priorite, :description)";

        $stmt = $this->db->prepare($sql);

        $stmt->execute([
            "titre" => $title,
            "demandeur" => $requester,
            "categorie" => $category,
            "priorite" => $priority,
            "description" => $description
        ]);

        return [
            "id" => (int) $this->db->lastInsertId(),
            "message" => "Request created successfully."
        ];
    }

    // =====================================
    // UPDATE REQUEST
    // =====================================

    public function update($id, $data) {

        $stmt = $this->db->prepare(
            "SELECT * FROM demandes WHERE id = :id"
        );

        $stmt->execute(["id" => $id]);

        $request = $stmt->fetch();

        if (!$request) {
            throw new OutOfBoundsException(
                "Request not found."
            );
        }

        $fields = [];
        $params = ["id" => $id];

        // Update priority
        if (array_key_exists("priorite", $data)) {

            if (!in_array(
                $data["priorite"],
                ["Basse", "Normale", "Haute"],
                true
            )) {
                throw new InvalidArgumentException(
                    "Invalid priority."
                );
            }

            $fields[] = "priorite = :priorite";
            $params["priorite"] = $data["priorite"];
        }

        // Update status
        if (array_key_exists("statut", $data)) {

            $currentStatus = $request["statut"];
            $newStatus = $data["statut"];

            $allowedTransitions = [
                "Nouveau" => "En cours",
                "En cours" => "Résolu"
            ];

            if ($newStatus !== $currentStatus) {

                if (
                    !isset($allowedTransitions[$currentStatus]) ||
                    $allowedTransitions[$currentStatus] !== $newStatus
                ) {
                    throw new InvalidArgumentException(
                        "Invalid status transition."
                    );
                }

                $fields[] = "statut = :statut";
                $params["statut"] = $newStatus;
            }
        }

        if (empty($fields)) {

            throw new InvalidArgumentException(
                "No valid changes provided."
            );
        }

        $sql = "UPDATE demandes SET " .
               implode(", ", $fields) .
               " WHERE id = :id";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return [
            "message" => "Request updated successfully."
        ];
    }

    // =====================================
    // DELETE REQUEST
    // =====================================

    public function delete($id) {

        $stmt = $this->db->prepare(
            "DELETE FROM demandes WHERE id = :id"
        );

        $stmt->execute(["id" => $id]);

        if ($stmt->rowCount() === 0) {

            throw new OutOfBoundsException(
                "Request not found."
            );
        }

        return [
            "message" => "Request deleted successfully."
        ];
    }
}
