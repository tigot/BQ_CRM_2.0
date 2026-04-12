$password = 'xagau7kFxrtepfdm@vdu'
$env:SSHPASS = $password

# Try using plink or expect-like approach
$proc = New-Object System.Diagnostics.Process
$proc.StartInfo.FileName = "ssh"
$proc.StartInfo.Arguments = "-o StrictHostKeyChecking=no ubuntu@195.210.47.213 `"ls /home/ubuntu`""
$proc.StartInfo.UseShellExecute = $false
$proc.StartInfo.RedirectStandardInput = $true
$proc.StartInfo.RedirectStandardOutput = $true
$proc.StartInfo.RedirectStandardError = $true
$proc.Start()

Start-Sleep -Seconds 2
$proc.StandardInput.WriteLine($password)
$proc.StandardInput.Flush()

Start-Sleep -Seconds 5
$output = $proc.StandardOutput.ReadToEnd()
$err = $proc.StandardError.ReadToEnd()
Write-Host "OUTPUT: $output"
Write-Host "ERROR: $err"
