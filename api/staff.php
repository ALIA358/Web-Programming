<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);

require_once "db.php";

$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $sql = "SELECT
                id,
                staff_name,
                staff_role,
                staff_contact,
                staff_shift,
                joining_date,
                staff_status,
                staff_notes
            FROM staff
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

    $staffName = trim($input["staff_name"] ?? "");
    $staffRole = trim($input["staff_role"] ?? "");
    $staffContact = trim($input["staff_contact"] ?? "");
    $staffShift = trim($input["staff_shift"] ?? "");
    $joiningRaw = trim($input["joining_date"] ?? "");
    $staffStatus = trim($input["staff_status"] ?? "Active");
    $staffNotes = trim($input["staff_notes"] ?? "");

    if ($staffName === "" || $staffRole === "" || $staffContact === "" || $staffShift === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Name, role, contact, and shift are required."]);
        exit;
    }

    $joiningDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $joiningRaw) ? $joiningRaw : date("Y-m-d");
    $notesVal = $staffNotes !== "" ? $staffNotes : null;

    $stmt = $conn->prepare(
        "INSERT INTO staff (staff_name, staff_role, staff_contact, staff_shift, joining_date, staff_status, staff_notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)"
    );

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("sssssss", $staffName, $staffRole, $staffContact, $staffShift, $joiningDate, $staffStatus, $notesVal);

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
    $id = intval($input["id"] ?? $input["staff_id"] ?? 0);

    if ($id <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid staff id is required."]);
        exit;
    }

    $staffName = trim($input["staff_name"] ?? "");
    $staffRole = trim($input["staff_role"] ?? "");
    $staffContact = trim($input["staff_contact"] ?? "");
    $staffShift = trim($input["staff_shift"] ?? "");
    $joiningRaw = trim($input["joining_date"] ?? "");
    $staffStatus = trim($input["staff_status"] ?? "Active");
    $staffNotes = trim($input["staff_notes"] ?? "");

    if ($staffName === "" || $staffRole === "" || $staffContact === "" || $staffShift === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Name, role, contact, and shift are required."]);
        exit;
    }

    $joiningDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $joiningRaw) ? $joiningRaw : date("Y-m-d");
    $notesVal = $staffNotes !== "" ? $staffNotes : null;

    $stmt = $conn->prepare(
        "UPDATE staff
         SET staff_name = ?, staff_role = ?, staff_contact = ?, staff_shift = ?, joining_date = ?, staff_status = ?, staff_notes = ?
         WHERE id = ?"
    );

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("sssssssi", $staffName, $staffRole, $staffContact, $staffShift, $joiningDate, $staffStatus, $notesVal, $id);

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
    $id = intval($_GET["id"] ?? $_GET["staff_id"] ?? 0);
    if ($id <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid staff id is required."]);
        exit;
    }

    $stmt = $conn->prepare("DELETE FROM staff WHERE id = ?");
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