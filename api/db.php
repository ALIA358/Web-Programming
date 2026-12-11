<?php
header("Content-Type: application/json; charset=UTF-8");

$host = "127.0.0.1";
$port = 3307;
$user = "root";
$pass = "";
$dbname = "orphanage_db";

$conn = new mysqli($host, $user, $pass, $dbname, $port);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "message" => "Database connection failed: " . $conn->connect_error
    ]);
    exit;
}

$conn->set_charset("utf8mb4");