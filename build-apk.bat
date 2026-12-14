
@echo off
echo ==========================
echo Building MindMe Web...
echo ==========================
call npm run build
if errorlevel 1 goto error

echo ==========================
echo Syncing Android...
echo ==========================
call npx cap sync android
if errorlevel 1 goto error

echo ==========================
echo Building APK...
echo ==========================
cd android
call gradlew.bat assembleDebug
if errorlevel 1 goto error

echo.
echo BUILD SUCCESSFUL!
echo APK: android\app\build\outputs\apk\debug\app-debug.apk
pause
exit /b 0

:error
echo.
echo BUILD FAILED!
pause
exit /b 1
