@echo off
chcp 65001 >nul
title Dua Party After Death len mang
cd /d "%~dp0"
where git >nul 2>nul || (echo May chua co Git: https://git-scm.com & pause & exit /b 1)
echo Dang day ma len https://github.com/zizizi199/party-after-death ...
echo Neu hien cua so dang nhap GitHub thi dang nhap tai khoan zizizi199.
echo.
git push -u origin main
if errorlevel 1 (echo. & echo Day ma khong duoc. Chup man hinh nay gui lai. & pause & exit /b 1)
echo.
echo XONG. Render tu dung ban moi trong vai phut.
pause
