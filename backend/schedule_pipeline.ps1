$ProjectRoot = Split-Path -Parent $PSScriptRoot

$PythonPath = Join-Path $ProjectRoot ".venv\Scripts\python.exe"

$PipelinePath = Join-Path $ProjectRoot "backend\pipeline.py"

$TaskName = "Mark8_SHELF_Daily_Pipeline"

if (-not (Test-Path $PythonPath)) {
    throw "Python environment not found"
}

if (-not (Test-Path $PipelinePath)) {
    throw "Pipeline script not found"
}

$Action = New-ScheduledTaskAction `
    -Execute $PythonPath `
    -Argument ('"{0}"' -f $PipelinePath) `
    -WorkingDirectory $ProjectRoot

$Trigger = New-ScheduledTaskTrigger `
    -Daily `
    -At "10:00AM"

$Settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 10)

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $Action `
    -Trigger $Trigger `
    -Settings $Settings `
    -Description "Daily Mark8 SHELF product extraction and price tracking" `
    -Force

Write-Host "Pipeline scheduled successfully!"