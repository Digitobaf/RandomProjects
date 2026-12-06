@echo off
cd /d "%~dp0"
node tools\corkboard\apply-revisions.mjs
if errorlevel 1 (
 echo.
 echo Update stopped. Read the message above; your previous files are preserved.
)
echo.
pause
