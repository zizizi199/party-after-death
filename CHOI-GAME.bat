@echo off
chcp 65001 >nul
title Party After Death
cd /d "%~dp0"
where node >nul 2>nul || (echo Chua co Node.js. Cai ban 22 tro len tai https://nodejs.org roi chay lai. & pause & exit /b 1)
node -e "process.exit(+process.versions.node.split('.')[0]<22?1:0)" || (echo Node.js dang cu, can ban 22 tro len: https://nodejs.org & pause & exit /b 1)
netstat -ano | findstr "LISTENING" | findstr ":2567 " >nul && (echo Cong 2567 dang co chuong trinh chay, mo thang trang game. & start "" http://localhost:2567 & pause & exit /b 0)
if exist "node_modules\tsx\dist\cli.mjs" goto build
echo Lan dau chay: dang tai thu vien, cho khoang 1 phut...
where yarn >nul 2>nul && (call yarn install --frozen-lockfile) || (call npm install --no-package-lock)
if not exist "node_modules\tsx\dist\cli.mjs" (echo Tai thu vien khong duoc. Chup man hinh nay gui lai. & pause & exit /b 1)
:build
echo Dang dung giao dien...
pushd apps\client
call node "..\..\node_modules\vite\bin\vite.js" build --logLevel error
if errorlevel 1 (popd & echo Dung giao dien bi loi. Chup man hinh nay gui lai. & pause & exit /b 1)
popd
echo.
echo Game tu mo trong trinh duyet sau vai giay. Dong cua so nay la tat game.
echo Ban be cung Wi-Fi: mo dia chi ghi o dong ben duoi.
start "" /min cmd /c "timeout /t 4 /nobreak >nul & start http://localhost:2567"
node "node_modules\tsx\dist\cli.mjs" "apps\server\src\index.ts"
pause
