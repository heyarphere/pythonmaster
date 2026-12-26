# Run manually once, as the ordinary Windows user that owns the backup settings.
# This script is never invoked by PyPath or by CI.
$ErrorActionPreference = 'Stop'
$homeDir = Join-Path $env:APPDATA 'PyPathBackup'
$scriptPath = Join-Path $homeDir 'backup.py'
foreach ($name in 'backup.py','pg_service.conf','pgpass.conf','destination.txt','recipient.crt') {
    if (-not (Test-Path -LiteralPath (Join-Path $homeDir $name) -PathType Leaf)) {
        throw "Missing $name. Complete the private setup first."
    }
}
$python = (Get-Command python.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
$action = New-ScheduledTaskAction -Execute $python -Argument ('-I "' + $scriptPath + '" --notify') -WorkingDirectory $homeDir
$trigger = New-ScheduledTaskTrigger -Daily -At '19:00'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'PyPath encrypted backup' -Action $action -Trigger $trigger -Settings $settings -Principal $principal
