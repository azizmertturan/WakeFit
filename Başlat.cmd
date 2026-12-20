@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
 python -m venv .venv || goto fail
)
set "PY=.venv\Scripts\python.exe"
"%PY%" -c "import numpy,cv2; assert hasattr(cv2,'QRCodeEncoder_create')" 2>nul
if errorlevel 1 (
 "%PY%" -m pip install -r requirements.txt || goto fail
)
"%PY%" desktop\server.py
if errorlevel 1 goto fail
exit /b 0
:fail
echo WakeFit baslatilamadi. Yukaridaki hatayi ve README.md dosyasini kontrol edin.
pause
exit /b 1
