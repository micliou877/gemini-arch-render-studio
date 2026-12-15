@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在啟動 Gemini 建築素模 Render Studio...
start "" "http://127.0.0.1:3456"
node server.mjs
pause
