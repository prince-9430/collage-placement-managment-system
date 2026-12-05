@echo off
setlocal
cd /d "%~dp0"

set "JAVAC_BIN=javac"
set "JAVA_BIN=java"

if exist "C:\Users\DELL\AppData\Local\Programs\Eclipse Adoptium\jdk-17.0.9.9-hotspot\bin\javac.exe" (
    set "JAVAC_BIN=C:\Users\DELL\AppData\Local\Programs\Eclipse Adoptium\jdk-17.0.9.9-hotspot\bin\javac.exe"
    set "JAVA_BIN=C:\Users\DELL\AppData\Local\Programs\Eclipse Adoptium\jdk-17.0.9.9-hotspot\bin\java.exe"
) else if defined JAVA_HOME (
    if exist "%JAVA_HOME%\bin\javac.exe" (
        set "JAVAC_BIN=%JAVA_HOME%\bin\javac.exe"
        set "JAVA_BIN=%JAVA_HOME%\bin\java.exe"
    )
)

set "SOURCE=src\main\java\com\apexpulse\scanner\MarketScannerServer.java"
if not exist target\classes mkdir target\classes
"%JAVAC_BIN%" --add-modules jdk.httpserver -d target\classes "%SOURCE%"
if errorlevel 1 exit /b %errorlevel%
"%JAVA_BIN%" --add-modules jdk.httpserver -cp target\classes com.apexpulse.scanner.MarketScannerServer
