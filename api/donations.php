<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);

require_once "db.php";

$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $sql = "SELECT
                id,
                donor_name,
                contact,
                amount,
                donation_date,
                donation_type,
                details
            FROM donations
            ORDER BY id DESC";

    $result = $conn->query($sql);
    if (!$result) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Query error: " . $conn->error]);
        exit;
    }

    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }

    echo json_encode(["success" => true, "data" => $rows]);
    exit;
}

if ($method === "POST") {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];

    $donorName = trim($input["donor_name"] ?? "");
    $contact = trim($input["contact"] ?? "");
    $amount = isset($input["amount"]) ? (float)$input["amount"] : 0;
    $dateRaw = trim($input["donation_date"] ?? "");
    $donationType = trim($input["donation_type"] ?? "");
    $details = trim($input["details"] ?? "");

    if ($donorName === "" || $contact === "" || $amount <= 0 || $donationType === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "All required fields must be filled."]);
        exit;
    }

    $donationDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateRaw) ? $dateRaw : date("Y-m-d");
    $detailsVal = $details !== "" ? $details : null;

    $stmt = $conn->prepare(
        "INSERT INTO donations (donor_name, contact, amount, donation_date, donation_type, details)
         VALUES (?, ?, ?, ?, ?, ?)"
    );

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("ssdsss", $donorName, $contact, $amount, $donationDate, $donationType, $detailsVal);

    if ($stmt->execute()) {
        echo json_encode(["success" => true, "id" => $conn->insert_id]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Insert error: " . $stmt->error]);
    }

    $stmt->close();
    exit;
}

if ($method === "PUT") {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];
    $id = intval($input["id"] ?? 0);

    if ($id <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid id is required."]);
        exit;
    }

    $donorName = trim($input["donor_name"] ?? "");
    $contact = trim($input["contact"] ?? "");
    $amount = isset($input["amount"]) ? (float)$input["amount"] : 0;
    $dateRaw = trim($input["donation_date"] ?? "");
    $donationType = trim($input["donation_type"] ?? "");
    $details = trim($input["details"] ?? "");

    if ($donorName === "" || $contact === "" || $amount <= 0 || $donationType === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "All required fields must be filled."]);
        exit;
    }

    $donationDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateRaw) ? $dateRaw : date("Y-m-d");
    $detailsVal = $details !== "" ? $details : null;

    $stmt = $conn->prepare(
        "UPDATE donations
         SET donor_name = ?, contact = ?, amount = ?, donation_date = ?, donation_type = ?, details = ?
         WHERE id = ?"
    );

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("ssdsssi", $donorName, $contact, $amount, $donationDate, $donationType, $detailsVal, $id);

    if ($stmt->execute()) {
        echo json_encode(["success" => true]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Update error: " . $stmt->error]);
    }

    $stmt->close();
    exit;
}

if ($method === "DELETE") {
    $id = intval($_GET["id"] ?? 0);
    if ($id <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid id is required."]);
        exit;
    }

    $stmt = $conn->prepare("DELETE FROM donations WHERE id = ?");
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("i", $id);

    if ($stmt->execute()) {
        echo json_encode(["success" => true]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Delete error: " . $stmt->error]);
    }

    $stmt->close();
    exit;
}

http_response_code(405);
echo json_encode(["success" => false, "message" => "Method not allowed."]);