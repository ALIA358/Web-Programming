<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);

require_once "db.php";

$method = $_SERVER["REQUEST_METHOD"];

if ($method === "GET") {
    $sql = "SELECT
                child_id,
                name,
                gender,
                date_of_birth,
                admission_date,
                guardian,
                class,
                medical_history,
                academic_record,
                status,
                disease_name,
                medical_status,
                last_checkup,
                grade_level,
                attendance_rate,
                academic_percentage
            FROM children
            ORDER BY child_id DESC";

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
    while ($row = $result->fetch_assoc()) {
        $rows[] = $row;
    }

    echo json_encode([
        "success" => true,
        "data" => $rows
    ]);
    exit;
}

if ($method === "POST") {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];

    $name = trim($input["name"] ?? "");
    $gender = trim($input["gender"] ?? "");
    $dobRaw = trim($input["date_of_birth"] ?? "");
    $admissionRaw = trim($input["admission_date"] ?? "");
    $guardian = trim($input["guardian"] ?? "");

    if ($name === "" || $gender === "") {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Name and gender are required."]);
        exit;
    }

    $dateOfBirth = preg_match('/^\d{4}-\d{2}-\d{2}$/', $dobRaw) ? $dobRaw : null;
    $admissionDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $admissionRaw) ? $admissionRaw : date("Y-m-d");
    $guardianVal = $guardian !== "" ? $guardian : null;

    $diseaseName = "Healthy / Routine";
    $medicalStatus = "Healthy";
    $lastCheckup = date("Y-m-d");
    $gradeLevel = "Grade 1";
    $attendanceRate = 94;
    $academicPercentage = 85.00;
    $academicRecord = "CareNest Public School, Islamabad";
    $status = "Active";

    $stmt = $conn->prepare(
        "INSERT INTO children (
            name, gender, date_of_birth, admission_date, guardian,
            class, medical_history, academic_record, status,
            disease_name, medical_status, last_checkup,
            grade_level, attendance_rate, academic_percentage
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );

    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }

    $stmt->bind_param(
        "sssssssssssssid",
        $name,
        $gender,
        $dateOfBirth,
        $admissionDate,
        $guardianVal,
        $gradeLevel,
        $diseaseName,
        $academicRecord,
        $status,
        $diseaseName,
        $medicalStatus,
        $lastCheckup,
        $gradeLevel,
        $attendanceRate,
        $academicPercentage
    );

    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "child_id" => $conn->insert_id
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
    $childId = intval($input["child_id"] ?? 0);
    $section = trim($input["section"] ?? "");

    if ($childId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid child_id is required."]);
        exit;
    }

    if ($section === "medical") {
        $diseaseName = trim($input["disease_name"] ?? "Healthy / Routine");
        $medicalStatus = trim($input["medical_status"] ?? "Healthy");
        $lastCheckupRaw = trim($input["last_checkup"] ?? "");
        $lastCheckup = preg_match('/^\d{4}-\d{2}-\d{2}$/', $lastCheckupRaw) ? $lastCheckupRaw : date("Y-m-d");

        $stmt = $conn->prepare(
            "UPDATE children
             SET disease_name = ?, medical_status = ?, medical_history = ?, last_checkup = ?
             WHERE child_id = ?"
        );
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
            exit;
        }
        $stmt->bind_param("ssssi", $diseaseName, $medicalStatus, $diseaseName, $lastCheckup, $childId);
    } elseif ($section === "academic") {
        $gradeLevel = trim($input["grade_level"] ?? "Grade 1");
        $attendanceRate = intval($input["attendance_rate"] ?? 90);
        $academicPercentage = floatval($input["academic_percentage"] ?? 85);
        $academicRecord = trim($input["academic_record"] ?? "");

        $stmt = $conn->prepare(
            "UPDATE children
             SET grade_level = ?, class = ?, attendance_rate = ?, academic_percentage = ?, academic_record = ?
             WHERE child_id = ?"
        );
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
            exit;
        }
        $stmt->bind_param("ssidsi", $gradeLevel, $gradeLevel, $attendanceRate, $academicPercentage, $academicRecord, $childId);
    } else {
        // Default / profile / basic / general update
        $name = trim($input["name"] ?? "");
        $gender = trim($input["gender"] ?? "");
        $dobRaw = trim($input["date_of_birth"] ?? "");
        $admissionRaw = trim($input["admission_date"] ?? "");
        $guardian = trim($input["guardian"] ?? "");

        if ($name === "" || $gender === "") {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Name and gender are required."]);
            exit;
        }

        $dateOfBirth = preg_match('/^\d{4}-\d{2}-\d{2}$/', $dobRaw) ? $dobRaw : null;
        $admissionDate = preg_match('/^\d{4}-\d{2}-\d{2}$/', $admissionRaw) ? $admissionRaw : null;
        $guardianVal = $guardian !== "" ? $guardian : null;

        $stmt = $conn->prepare(
            "UPDATE children
             SET name = ?, gender = ?, date_of_birth = ?, admission_date = ?, guardian = ?
             WHERE child_id = ?"
        );
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
            exit;
        }
        $stmt->bind_param("sssssi", $name, $gender, $dateOfBirth, $admissionDate, $guardianVal, $childId);
    }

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
    $childId = intval($_GET["child_id"] ?? 0);
    if ($childId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => "Valid child_id is required."]);
        exit;
    }

    $stmt = $conn->prepare("DELETE FROM children WHERE child_id = ?");
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
        exit;
    }
    $stmt->bind_param("i", $childId);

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