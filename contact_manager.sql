
-- Create the contact_manager database if it doesn't exist
CREATE DATABASE IF NOT EXISTS contact_manager;

-- Use the contact_manager database
USE contact_manager;

-- Create the contacts table
CREATE TABLE IF NOT EXISTS contacts (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(20),
    image VARCHAR(255),
    PRIMARY KEY (id)
);

