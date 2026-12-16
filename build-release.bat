@echo off
rem Gera o APK de RELEASE (assinado) do LuVitta, para enviar. De dois cliques ou rode no terminal.
setlocal
cd /d "%~dp0"

rem O app precisa de Java 21 ou superior (o do Android Studio); sobrepoe qualquer JAVA_HOME antigo.
if exist "%USERPROFILE%\.jdks\jbr-21.0.11\bin\java.exe" (set "JAVA_HOME=%USERPROFILE%\.jdks\jbr-21.0.11") else if exist "C:\Program Files\Android\Android Studio\jbr\bin\java.exe" set "JAVA_HOME=C:\Program Files\Android\Android Studio\jbr"
if not defined ANDROID_HOME set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
> android\local.properties echo sdk.dir=%ANDROID_HOME:\=/%

echo [1/3] Compilando o app web...
call npm run build || goto :erro
echo [2/3] Sincronizando com o Android...
call npx cap sync android || goto :erro
echo [3/3] Gerando o APK...
pushd android
call .\gradlew.bat assembleRelease || (popd & goto :erro)
popd
copy /y android\app\build\outputs\apk\release\app-release.apk LuVitta-release.apk >nul
echo.
echo Pronto! APK em: %~dp0LuVitta-release.apk
if "%1"=="" pause
exit /b 0

:erro
echo.
echo Falhou. Veja a mensagem acima.
if "%1"=="" pause
exit /b 1
