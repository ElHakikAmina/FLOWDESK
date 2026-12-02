
<?php

class Database {

    private $host = "localhost";
    private $database = "flowdesk";
    private $username = "root";
    private $password = "";

    public function connect() {

        try {

            $connection = new PDO(
                "mysql:host=" . $this->host .
                ";dbname=" . $this->database .
                ";charset=utf8mb4",

                $this->username,
                $this->password
            );

            $connection->setAttribute(
                PDO::ATTR_ERRMODE,
                PDO::ERRMODE_EXCEPTION
            );

            $connection->setAttribute(
                PDO::ATTR_DEFAULT_FETCH_MODE,
                PDO::FETCH_ASSOC
            );

            return $connection;

        } catch (PDOException $e) {

            error_log($e->getMessage());

            throw new RuntimeException(
                "Database connection failed."
            );
        }
    }
}
