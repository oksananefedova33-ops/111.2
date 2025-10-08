<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

$db = dirname(__DIR__, 2) . '/data/zerro_blog.db';
$pdo = new PDO('sqlite:' . $db);
$pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// Создаём таблицу настроек холста
$pdo->exec("CREATE TABLE IF NOT EXISTS canvas_settings (
    key TEXT PRIMARY KEY,
    value TEXT
)");

$action = $_REQUEST['action'] ?? '';

switch($action) {
    case 'get':
        // Получить текущую высоту
        $stmt = $pdo->query("SELECT value FROM canvas_settings WHERE key='editor_height'");
        $height = (int)($stmt->fetchColumn() ?: 1500);
        echo json_encode(['ok' => true, 'height' => $height]);
        break;
        
    case 'save':
        // Сохранить новую высоту
        $height = (int)($_POST['height'] ?? 1500);
        
        // Валидация
        if ($height < 1500 || $height > 10000) {
            echo json_encode(['ok' => false, 'error' => 'Высота должна быть от 1500 до 10000']);
            exit;
        }
        
        $stmt = $pdo->prepare("INSERT OR REPLACE INTO canvas_settings (key, value) VALUES ('editor_height', ?)");
        $stmt->execute([(string)$height]);
        
        echo json_encode(['ok' => true, 'height' => $height]);
        break;
        
    case 'reset':
        // Сбросить на дефолт
        $pdo->exec("DELETE FROM canvas_settings WHERE key='editor_height'");
        echo json_encode(['ok' => true, 'height' => 1500]);
        break;
        
    default:
        echo json_encode(['ok' => false, 'error' => 'Unknown action']);
}