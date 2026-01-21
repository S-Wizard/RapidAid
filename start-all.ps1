# Kill all Node.js processes to clear ports
taskkill /F /IM node.exe
Write-Host "All Node processes killed."

# Start Server
Start-Process powershell -ArgumentList "cd server; npm run dev" -WindowStyle Normal
Write-Host "Server started on port 5000..."
Start-Sleep -Seconds 5

# Start PWA
Start-Process powershell -ArgumentList "cd client-pwa; npm run dev" -WindowStyle Normal
Write-Host "User App (PWA) started on port 3000..."

# Start Admin
Start-Process powershell -ArgumentList "cd client-admin; npm run dev" -WindowStyle Normal
Write-Host "Admin Dashboard started on port 3001..."

# Start Driver
Start-Process powershell -ArgumentList "cd client-driver; npm run dev" -WindowStyle Normal
Write-Host "Driver App started on port 3002..."

Write-Host "SYSTEM RESTARTED. Please wait 10-20 seconds for everything to load."
