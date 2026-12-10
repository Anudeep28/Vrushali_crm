param(
  [Parameter(Mandatory = $true)][string]$CmdFile
)

# Start the CRM's local PostgreSQL batch file without creating a console window.
# The node helper writes start-postgres.cmd into .pgdata, then calls this script.
Start-Process -FilePath $env:ComSpec -ArgumentList @('/d', '/s', '/c', ('""' + $CmdFile + '""')) -WindowStyle Hidden
