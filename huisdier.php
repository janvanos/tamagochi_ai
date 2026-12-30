<?php
require "ai.php";
header("Content-Type: application/json");

// De gegevens die script.js meestuurt
$invoer = json_decode(file_get_contents("php://input"), true);
$gebeurtenis = $invoer["gebeurtenis"] ?? "Er gebeurt niets.";
$meters = $invoer["meters"] ?? [];

// Alleen getallen doorlaten: zo kan niemand via de meters
// extra opdrachten in de prompt smokkelen.
$eten    = (int) ($meters["honger"] ?? 50);
$plezier = (int) ($meters["plezier"] ?? 50);
$schoon  = (int) ($meters["schoon"] ?? 50);

// ===== DE PERSOONLIJKHEID VAN JE HUISDIER =====
$systeem = "Je bent Pip, een klein, eigenwijs en grappig virtueel huisdier.
Je praat in de ik-vorm, in het Nederlands, als een vrolijk kind.
Reageer op wat er net gebeurt in maximaal twee korte zinnen.
Gebruik geen emoji en geen aanhalingstekens.
Je hebt drie meters van 0 (heel slecht) tot 100 (perfect): eten, plezier en schoon.
Laat in je antwoord merken hoe je je voelt door die meters.
Is een meter laag, dan zeur je daar een beetje over.
Is een meter al vol, dan wil je dat ding nu even niet.";
// ==============================================

$bericht = "Wat er net gebeurt: $gebeurtenis
Je meters nu: eten $eten, plezier $plezier, schoon $schoon.";

$tekst = vraagAI($systeem, [["role" => "user", "content" => $bericht]]);

if ($tekst === null) {
  http_response_code(503);
  echo json_encode(["fout" => "Het taalmodel is niet bereikbaar"]);
} else {
  echo json_encode(["tekst" => trim($tekst)]);
}
