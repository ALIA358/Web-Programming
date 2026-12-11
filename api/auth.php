<?php
ini_set("display_errors", 0);
error_reporting(E_ALL);

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once "db.php";

$method = $_SERVER["REQUEST_METHOD"];

function fetchUserById(mysqli $conn, int $userId): ?array {
    $stmt = $conn->prepare("SELECT id, full_name, email, role, avatar_url FROM users WHERE id = ? LIMIT 1");
    if (!$stmt) return null;
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res ? $res->fetch_assoc() : null;
    $stmt->close();
    return $user ?: null;
}

if ($method === "GET") {
    $userId = intval($_SESSION["user_id"] ?? 0);
    if ($userId > 0) {
        $user = fetchUserById($conn, $userId);
        if ($user) {
            echo json_encode([
                "success" => true,
                "authenticated" => true,
                "user" => $user
            ]);
            exit;
        }
        unset($_SESSION["user_id"]);
    }

    echo json_encode([
        "success" => true,
        "authenticated" => false,
        "user" => null
    ]);
    exit;
}

if ($method === "POST") {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];
    $action = trim($input["action"] ?? "login");

    if ($action === "logout") {
        unset($_SESSION["user_id"]);
        echo json_encode([
            "success" => true,
            "authenticated" => false,
            "message" => "Logged out."
        ]);
        exit;
    }

    if ($action === "signup") {
        $fullName = trim($input["full_name"] ?? "");
        $email = strtolower(trim($input["email"] ?? ""));
        $password = (string)($input["password"] ?? "");
        $role = trim($input["role"] ?? "Warden / Admin");

        if ($fullName === "") {
            $base = explode("@", $email)[0] ?? "User";
            $fullName = ucwords(str_replace([".", "_", "-"], " ", $base));
        }

        if ($email === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Please enter a valid email address."]);
            exit;
        }

        if (strlen($password) < 4) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Password must be at least 4 characters."]);
            exit;
        }

        $check = $conn->prepare("SELECT id FROM users WHERE email = ? LIMIT 1");
        if (!$check) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
            exit;
        }
        $check->bind_param("s", $email);
        $check->execute();
        $exists = $check->get_result()?->fetch_assoc();
        $check->close();

        if ($exists) {
            http_response_code(409);
            echo json_encode(["success" => false, "message" => "Account already exists with this email. Please log in instead."]);
            exit;
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $conn->prepare("INSERT INTO users (full_name, email, password_hash, role) VALUES (?, ?, ?, ?)");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
            exit;
        }

        $stmt->bind_param("ssss", $fullName, $email, $hash, $role);
        if (!$stmt->execute()) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Signup error: " . $stmt->error]);
            $stmt->close();
            exit;
        }

        $newId = intval($conn->insert_id);
        $stmt->close();

        $_SESSION["user_id"] = $newId;
        $user = fetchUserById($conn, $newId);

        echo json_encode([
            "success" => true,
            "authenticated" => true,
            "message" => "Account created successfully. You are now registered and logged in.",
            "user" => $user
        ]);
        exit;
    }

    if ($action === "login") {
        $email = strtolower(trim($input["email"] ?? ""));
        $password = (string)($input["password"] ?? "");
        $role = trim($input["role"] ?? "");

        if ($email === "" || $password === "") {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Email and password are required."]);
            exit;
        }

        $stmt = $conn->prepare("SELECT id, full_name, email, password_hash, role, avatar_url FROM users WHERE email = ? LIMIT 1");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
            exit;
        }

        $stmt->bind_param("s", $email);
        $stmt->execute();
        $user = $stmt->get_result()?->fetch_assoc();
        $stmt->close();

        // Strict check: only registered (signed-up) users in `users` table can log in
        if (!$user) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "require_signup" => true,
                "message" => "No account found for this email. Please sign up first."
            ]);
            exit;
        }

        if (!password_verify($password, $user["password_hash"])) {
            http_response_code(401);
            echo json_encode([
                "success" => false,
                "message" => "Incorrect password. Please try again."
            ]);
            exit;
        }

        $uid = intval($user["id"]);
        if ($role !== "" && $role !== $user["role"]) {
            $updRole = $conn->prepare("UPDATE users SET role = ? WHERE id = ?");
            if ($updRole) {
                $updRole->bind_param("si", $role, $uid);
                $updRole->execute();
                $updRole->close();
                $user["role"] = $role;
            }
        }

        unset($user["password_hash"]);
        $_SESSION["user_id"] = $uid;

        echo json_encode([
            "success" => true,
            "authenticated" => true,
            "message" => "Logged in successfully.",
            "user" => $user
        ]);
        exit;
    }

    if ($action === "profile") {
        $userId = intval($_SESSION["user_id"] ?? 0);
        if ($userId <= 0) {
            http_response_code(401);
            echo json_encode([
                "success" => false,
                "require_signup" => true,
                "message" => "Please sign up or log in first to save profile changes to the database."
            ]);
            exit;
        }

        $fullName = trim($input["full_name"] ?? "");
        $email = strtolower(trim($input["email"] ?? ""));
        $role = trim($input["role"] ?? "Warden / Admin");
        $avatarUrl = $input["avatar_url"] ?? null;

        if ($fullName === "" || $email === "") {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Full name and email are required."]);
            exit;
        }

        $stmt = $conn->prepare("UPDATE users SET full_name = ?, email = ?, role = ?, avatar_url = ? WHERE id = ?");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Prepare error: " . $conn->error]);
            exit;
        }

        $stmt->bind_param("ssssi", $fullName, $email, $role, $avatarUrl, $userId);
        if (!$stmt->execute()) {
            http_response_code(500);
            echo json_encode(["success" => false, "message" => "Profile update error: " . $stmt->error]);
            $stmt->close();
            exit;
        }
        $stmt->close();

        $user = fetchUserById($conn, $userId);
        echo json_encode([
            "success" => true,
            "authenticated" => true,
            "user" => $user
        ]);
        exit;
    }

    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Unsupported action."]);
    exit;
}

http_response_code(405);
echo json_encode(["success" => false, "message" => "Method not allowed."]);