
<?php

class DemandeService {
    private $db;

    private $categories = ['IT', 'RH', 'Autre'];
    private $priorities = ['Basse', 'Normale', 'Haute'];
    private $statuses = ['Nouveau', 'En cours', 'Résolu'];

    public function __construct(PDO $database) {
        $this->db = $database;
    }

    public function getAll($search = '', $status = '') {
        $sql = 'SELECT * FROM demandes WHERE 1=1';
        $params = [];

        if ($search !== '') {
            $sql .= ' AND (titre LIKE :title_search OR demandeur LIKE :requester_search)';
            $params['title_search'] = "%$search%";
            $params['requester_search'] = "%$search%";
        }

        if ($status !== '') {
            if (!in_array($status, $this->statuses, true)) {
                throw new InvalidArgumentException('Statut invalide.');
            }

            $sql .= ' AND statut = :status';
            $params['status'] = $status;
        }

        $sql .= ' ORDER BY date_creation DESC';

        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);

        return $stmt->fetchAll();
    }

    public function create($data) {
        $title = trim($data['titre'] ?? '');
        $requester = trim($data['demandeur'] ?? '');
        $category = $data['categorie'] ?? '';
        $priority = $data['priorite'] ?? 'Normale';
        $description = trim($data['description'] ?? '');

        if (mb_strlen($title) < 5 || mb_strlen($title) > 100) {
            throw new InvalidArgumentException(
                'Le titre doit contenir entre 5 et 100 caractères.'
            );
        }

        if (mb_strlen($requester) < 2 || mb_strlen($requester) > 60) {
            throw new InvalidArgumentException(
                'Le demandeur doit contenir entre 2 et 60 caractères.'
            );
        }

        if (!in_array($category, $this->categories, true)) {
            throw new InvalidArgumentException('Catégorie invalide.');
        }

        if (!in_array($priority, $this->priorities, true)) {
            throw new InvalidArgumentException('Priorité invalide.');
        }

        if (mb_strlen($description) < 20) {
            throw new InvalidArgumentException(
                'La description doit contenir au moins 20 caractères.'
            );
        }

        $sql = 'INSERT INTO demandes
        (titre, demandeur, categorie, priorite, description)
        VALUES
        (:titre, :demandeur, :categorie, :priorite, :description)';

        $stmt = $this->db->prepare($sql);

        $stmt->execute([
            'titre' => $title,
            'demandeur' => $requester,
            'categorie' => $category,
            'priorite' => $priority,
            'description' => $description
        ]);

        return [
            'id' => (int) $this->db->lastInsertId(),
            'message' => 'Demande créée avec succès.'
        ];
    }

    public function update($id, $data) {
        $stmt = $this->db->prepare(
            'SELECT * FROM demandes WHERE id = :id'
        );

        $stmt->execute(['id' => $id]);
        $current = $stmt->fetch();

        if (!$current) {
            throw new OutOfBoundsException('Demande introuvable.');
        }

        $updates = [];
        $params = ['id' => $id];

        if (isset($data['priorite'])) {
            if (!in_array($data['priorite'], $this->priorities, true)) {
                throw new InvalidArgumentException('Priorité invalide.');
            }

            $updates[] = 'priorite = :priorite';
            $params['priorite'] = $data['priorite'];
        }

        if (isset($data['statut'])) {
            $nextStatus = [
                'Nouveau' => 'En cours',
                'En cours' => 'Résolu',
                'Résolu' => null
            ];

            if (
                !isset($nextStatus[$current['statut']]) ||
                $data['statut'] !== $nextStatus[$current['statut']]
            ) {
                throw new InvalidArgumentException(
                    'Transition non autorisée. Nouveau → En cours → Résolu.'
                );
            }

            $updates[] = 'statut = :statut';
            $params['statut'] = $data['statut'];
        }

        if (empty($updates)) {
            throw new InvalidArgumentException(
                'Aucune modification valide.'
            );
        }

        $sql = 'UPDATE demandes SET ' .
            implode(', ', $updates) . ' WHERE id = :id';

        $this->db->prepare($sql)->execute($params);

        return ['message' => 'Demande mise à jour avec succès.'];
    }

    public function delete($id) {
        $stmt = $this->db->prepare(
            'DELETE FROM demandes WHERE id = :id'
        );

        $stmt->execute(['id' => $id]);

        if ($stmt->rowCount() === 0) {
            throw new OutOfBoundsException('Demande introuvable.');
        }

        return ['message' => 'Demande supprimée avec succès.'];
    }
}
