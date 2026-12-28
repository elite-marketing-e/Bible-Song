# Bible Song Pro - PDF pages to PNG with the reader built into Windows (Windows.Data.Pdf). ASCII only.
# Usage: powershell -File pdf.ps1 <args.json>   args: { file, outDir, width }
param([string]$ArgsFile)
$ErrorActionPreference = 'Stop'
$enc = New-Object System.Text.UTF8Encoding($false)
$a = [IO.File]::ReadAllText($ArgsFile, $enc) | ConvertFrom-Json
# Tells the server how far we are, and stops when it asks to (import cancelled in the panel).
function Step($n, $total) {
  if (Test-Path (Join-Path $a.outDir 'stop')) { throw 'cancelled' }
  try { [IO.File]::WriteAllText((Join-Path $a.outDir 'progress.txt'), "$n/$total") } catch {}
}
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  [void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
  [void][Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
  [void][Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
  $ext = [System.WindowsRuntimeSystemExtensions].GetMethods()
  $asOp = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  $asAct = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and !$_.IsGenericMethod })[0]
  function Wait-Op($op, $type) { $t = $asOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
  function Wait-Act($op) { $t = $asAct.Invoke($null, @($op)); $t.Wait() }
  $file = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync([string]$a.file)) ([Windows.Storage.StorageFile])
  $doc = Wait-Op ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
  $slides = @(); $ar = 0
  for ($i = 0; $i -lt $doc.PageCount; $i++) {
    Step $i $doc.PageCount
    $page = $doc.GetPage($i)
    $r = $page.Size.Width / $page.Size.Height
    if ($i -eq 0) { $ar = $r }
    # Landscape pages fill the width, portrait pages stay sharp at 1.5x the screen height.
    $w = [double]$a.width
    if ($r -lt 1) { $w = $w * 9 / 16 * 1.5 * $r }
    $sid = $i + 1
    foreach ($v in @(@("s$sid.png", $w), @("s$sid.th.png", [Math]::Min(480, 480 * $r)))) {
      $o = New-Object Windows.Data.Pdf.PdfPageRenderOptions
      $o.DestinationWidth = [uint32][Math]::Round($v[1]); $o.DestinationHeight = [uint32][Math]::Round($v[1] / $r)
      $ms = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
      Wait-Act ($page.RenderToStreamAsync($ms, $o))
      $net = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($ms.GetInputStreamAt(0))
      $fs = [IO.File]::Create((Join-Path $a.outDir $v[0]))
      $net.CopyTo($fs); $fs.Close(); $net.Dispose(); $ms.Dispose()
    }
    $page.Dispose()
    $slides += [ordered]@{ sid = $sid; hidden = $false; done = $true; boxes = @(); bg = $false; ar = [Math]::Round($r, 6) }
  }
  $out = [ordered]@{ ok = $true; ar = [Math]::Round($ar, 6); slides = $slides }
} catch {
  $e = $_.Exception; while ($e.InnerException) { $e = $e.InnerException }
  $out = @{ ok = $false; error = $e.Message + ' @' + $_.InvocationInfo.ScriptLineNumber }
}
[IO.File]::WriteAllText((Join-Path $a.outDir 'meta.json'), ($out | ConvertTo-Json -Depth 8 -Compress), $enc)
