<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);

require_once "db.php";

$method =$_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $sql = "SELECT
                item_id,
                item_name,
                category,
                quantity,
                unit,
                min_threshold,
                last_updated
            FROM inventory
            ORDER BY item_id DESC";

    $result = $conn->query($sql);
    if (!$result) {
        http_response_code(500);
        echo json_encode([
            "success" => false,
            "message" => "Query error: " . $conn->error
        ]);
        exit;
    }

    $rows = [];
    while ($row =$result->fetch_assoc()) {
        $rows[] =$row;
    }

    echo json_encode([
        "success" => true,
        "data" => $rows
    ]);
    exit;
}

if ($method === "POST") {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];

    $itemName = trim($input["item_name"] ?? "");
    $category = trim($input["category"] ?? "General");
    $quantity = isset($input["quantity"]) ? (float)$input["quantity"] : 0;
    $unit = trim($input["unit"] ?? "units");
    $minThreshold = isset($input["min_threshold"]) ? (float)$input["min_threshold"] : 10;

    if ($itemName === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Item name is required."]);
        exit;
    }

    if ($quantity < 0)$quantity = 0;
    if ($minThreshold < 0)$minThreshold = 0;

    $stmt =$conn->prepare(
        "INSERT INTO inventory (item_name, category, quantity, unit, min_threshold, last_updated)
         VALUES (?, ?, ?, ?, ?, NOW())"
    );

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("ssdsd", $itemName, $category,$quantity, $unit,$minThreshold);

    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "item_id" => $conn->insert_id
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Insert error: " . $stmt->error]);
    }

    $stmt->close();
    exit;
}

if ($method === "PUT") {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];
    $itemId = intval($input["item_id"] ?? 0);

    if ($itemId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid item_id is required."]);
        exit;
    }

    $itemName = trim($input["item_name"] ?? "");
    $category = trim($input["category"] ?? "General");
    $quantity = isset($input["quantity"]) ? (float)$input["quantity"] : 0;
    $unit = trim($input["unit"] ?? "units");
    $minThreshold = isset($input["min_threshold"]) ? (float)$input["min_threshold"] : 10;

    if ($itemName === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Item name is required."]);
        exit;
    }

    if ($quantity < 0)$quantity = 0;
    if ($minThreshold < 0)$minThreshold = 0;

    $stmt =$conn->prepare(
        "UPDATE inventory
         SET item_name = ?, category = ?, quantity = ?, unit = ?, min_threshold = ?, last_updated = NOW()
         WHERE item_id = ?"
    );

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("ssdsdi", $itemName,$category, $quantity,$unit, $minThreshold,$itemId);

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
    $itemId = intval($_GET["item_id"] ?? 0);
    if ($itemId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid item_id is required."]);
        exit;
    }

    $stmt =$conn->prepare("DELETE FROM inventory WHERE item_id = ?");
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param("i", $itemId);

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