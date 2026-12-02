
-- Create database
CREATE DATABASE IF NOT EXISTS flowdesk
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE flowdesk;

-- Create requests table
CREATE TABLE IF NOT EXISTS demandes (

    id INT AUTO_INCREMENT PRIMARY KEY,

    titre VARCHAR(100) NOT NULL,

    demandeur VARCHAR(60) NOT NULL,

    categorie ENUM('IT', 'RH', 'Autre') NOT NULL,

    priorite ENUM('Basse', 'Normale', 'Haute') NOT NULL,

    description TEXT NOT NULL,

    statut ENUM('Nouveau', 'En cours', 'Résolu')
        NOT NULL DEFAULT 'Nouveau',

    date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP

);
