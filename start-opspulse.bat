@echo off
title OpsPulse — IT Operations Dashboard
cd /d "%~dp0"
echo Menyalakan server OpsPulse...
start "" "http://localhost:5173/"
npm run dev
pause
