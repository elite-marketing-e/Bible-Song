# Bible Song Pro - PowerPoint bridge (ASCII only: Windows PowerShell 5.1 reads this file as ANSI).
# Usage: powershell -File ppt.ps1 <args.json>
# args: { op:'export', file, outDir, width, only:[slideId], edits:{ order:[slideId], slides:[...] } | null, saveAs }
# Writes <outDir>\meta.json. The file passed in is always a private work copy.
param([string]$ArgsFile)
$ErrorActionPreference = 'Stop'
$enc = New-Object System.Text.UTF8Encoding($false)
$a = [IO.File]::ReadAllText($ArgsFile, $enc) | ConvertFrom-Json
$inv = [Globalization.CultureInfo]::InvariantCulture
$hadPpt = @(Get-Process POWERPNT -ErrorAction SilentlyContinue).Count -gt 0
$app = $null; $pres = $null

# Tells the server how far we are, and stops when it asks to (import cancelled in the panel).
function Step($n, $total) {
  if (Test-Path (Join-Path $a.outDir 'stop')) { throw 'cancelled' }
  try { [IO.File]::WriteAllText((Join-Path $a.outDir 'progress.txt'), "$n/$total") } catch {}
}
function Get-TextKind($sh) {
  # Editable = plain shape or placeholder carrying text (not tables, charts, SmartArt, groups, media).
  try { if ($sh.HasTextFrame -and $sh.Type -ne 6 -and $sh.Type -ne 16 -and $sh.Visible) { return $true } } catch {}
  return $false
}
# One typed setter: PowerShell caches the first argument type it sees on a COM property.
function Set-Box($sh, [single]$l, [single]$t, [single]$w, [single]$h) { $sh.Width = $w; $sh.Height = $h; $sh.Left = $l; $sh.Top = $t }
function Convert-Text([string]$s) { return ($s -replace "`r`n", "`r") -replace "`n", "`r" }

function Set-TextDiff($tr, [string]$new) {
  # Replace only the part that changed, so bold/colour of the untouched words is kept.
  $old = [string]$tr.Text
  $new = Convert-Text $new
  $o = $old -replace "`v", "`r"
  if ($o -ceq $new) { return }
  $p = 0; $max = [Math]::Min($o.Length, $new.Length)
  while ($p -lt $max -and $o[$p] -ceq $new[$p]) { $p++ }
  $s = 0
  while ($s -lt ($max - $p) -and $o[$o.Length - 1 - $s] -ceq $new[$new.Length - 1 - $s]) { $s++ }
  $delLen = $o.Length - $p - $s
  $ins = $new.Substring($p, $new.Length - $p - $s)
  if ($o.Length -eq 0) { $tr.Text = $new; return }
  if ($delLen -gt 0) {
    if ($ins.Length -gt 0) { $tr.Characters($p + 1, $delLen).Text = $ins } else { $tr.Characters($p + 1, $delLen).Delete() }
  } elseif ($p -gt 0) { [void]$tr.Characters($p, 1).InsertAfter($ins) }
  else { [void]$tr.Characters(1, 1).InsertBefore($ins) }
}

try {
  $app = New-Object -ComObject PowerPoint.Application
  try { $app.AutomationSecurity = 3 } catch {}
  $app.DisplayAlerts = 1
  $pres = $app.Presentations.Open([string]$a.file, 0, 0, 0)
  Step 0 ([int]$pres.Slides.Count)
  $W = [double]$pres.PageSetup.SlideWidth; $H = [double]$pres.PageSetup.SlideHeight
  $dirty = New-Object 'System.Collections.Generic.HashSet[int]'
  $all = $true
  if ($a.edits) {
    $all = $false
    foreach ($es in @($a.edits.slides)) {
      if (-not $es) { continue }
      $sl = $pres.Slides.FindBySlideID([int]$es.id)
      [void]$dirty.Add([int]$es.id)
      foreach ($d in @($es.deleted)) {
        if ($null -eq $d) { continue }
        for ($i = $sl.Shapes.Count; $i -ge 1; $i--) { if ($sl.Shapes.Item($i).Id -eq [int]$d) { $sl.Shapes.Item($i).Delete(); break } }
      }
      foreach ($b in @($es.boxes)) {
        if (-not $b) { continue }
        $sh = $null
        if ($b.isNew) {
          $sh = $sl.Shapes.AddTextbox(1, $b.x / 100 * $W, $b.y / 100 * $H, $b.w / 100 * $W, $b.h / 100 * $H)
          $sh.TextFrame.WordWrap = -1
          $sh.TextFrame.AutoSize = 0
          $sh.TextFrame.TextRange.Text = (Convert-Text ([string]$b.t))
          if ($b.color) { $sh.TextFrame.TextRange.Font.Color.RGB = [int]$b.bgr }
        } else {
          for ($i = 1; $i -le $sl.Shapes.Count; $i++) { if ($sl.Shapes.Item($i).Id -eq [int]$b.id) { $sh = $sl.Shapes.Item($i); break } }
          if (-not $sh) { continue }
          if ($null -ne $b.t) { Set-TextDiff $sh.TextFrame.TextRange ([string]$b.t) }
        }
        if ($b.geom) {
          $sh.TextFrame.AutoSize = 0
          $sh.LockAspectRatio = 0
          Set-Box $sh ($b.x / 100 * $W) ($b.y / 100 * $H) ($b.w / 100 * $W) ($b.h / 100 * $H)
        }
        if ($b.scale) {
          $sh.TextFrame.AutoSize = 0
          foreach ($run in @($sh.TextFrame.TextRange.Runs())) { $run.Font.Size = [single][Math]::Max(1, [Math]::Round($run.Font.Size * [double]$b.scale, 1)) }
        }
        if ($b.isNew) { $sh.TextFrame.TextRange.Font.Size = [single][Math]::Max(1, [Math]::Round([double]$b.f / 100 * $W, 1)) }
        if ($b.al) { $sh.TextFrame.TextRange.ParagraphFormat.Alignment = @{ left = 1; center = 2; right = 3; justify = 4 }[[string]$b.al] }
      }
    }
    if ($a.edits.order) {
      $pos = 1
      foreach ($id in @($a.edits.order)) {
        $sl = $pres.Slides.FindBySlideID([int]$id)
        if ($sl.SlideIndex -ne $pos) { $sl.MoveTo($pos) }
        $pos++
      }
      # A slide that prints its own number changes picture when it moves.
      foreach ($sl in $pres.Slides) { try { if ($sl.HeadersFooters.SlideNumber.Visible) { [void]$dirty.Add([int]$sl.SlideID) } } catch {} }
    }
    $pres.Save()
  } elseif ($a.saveAs) { $pres.SaveAs([string]$a.saveAs, 24) }

  $pw = [int]$a.width; $ph = [int][Math]::Round($pw * $H / $W)
  $slides = @(); $total = [int]$pres.Slides.Count
  foreach ($sl in $pres.Slides) {
    Step $slides.Count $total
    $sid = [int]$sl.SlideID
    $do = $all -or $dirty.Contains($sid)
    $m = [ordered]@{ sid = $sid; hidden = [bool]$sl.SlideShowTransition.Hidden; done = $do; boxes = @(); media = @(); bg = $false }
    if ($do) {
      $media = @()
      foreach ($sh in $sl.Shapes) {
        $items = @($sh); if ($sh.Type -eq 6) { $items = @($sh.GroupItems) }
        foreach ($it in $items) {
          $mt = 0; try { $mt = [int]$it.MediaType } catch {}
          if ($mt -ne 2 -and $mt -ne 3) { continue }
          $media += [ordered]@{ id = [int]$it.Id
            x = [Math]::Round($it.Left / $W * 100, 4); y = [Math]::Round($it.Top / $H * 100, 4)
            w = [Math]::Round($it.Width / $W * 100, 4); h = [Math]::Round($it.Height / $H * 100, 4) }
        }
      }
      $m.media = $media
      $sl.Export((Join-Path $a.outDir "s$sid.png"), 'PNG', $pw, $ph)
      $sl.Export((Join-Path $a.outDir "s$sid.th.png"), 'PNG', 480, [int][Math]::Round(480 * $H / $W))
      $boxes = @()
      $blank = @()
      foreach ($sh in $sl.Shapes) {
        if (-not (Get-TextKind $sh)) { continue }
        $tf = $sh.TextFrame; $tr = $tf.TextRange
        if ($tr.Text.Length -eq 0) { continue }
        $f = $tr.Font
        $size = [double]$f.Size
        if ($size -le 0) { $size = [double]$tr.Characters(1, 1).Font.Size }
        $al = 'left'
        try { $al = @{ 1 = 'left'; 2 = 'center'; 3 = 'right'; 4 = 'justify' }[[int]$tr.ParagraphFormat.Alignment]; if (-not $al) { $al = 'left' } } catch {}
        $rgb = [int]$tr.Characters(1, 1).Font.Color.RGB
        $sp = 1.0
        try { if ($tr.ParagraphFormat.LineRuleWithin) { $sp = [double]$tr.ParagraphFormat.SpaceWithin } } catch {}
        if ($sp -le 0 -or $sp -gt 5) { $sp = 1.0 }
        $bullet = $false; try { $bullet = [bool]$tr.ParagraphFormat.Bullet.Visible } catch {}
        $boxes += [ordered]@{
          id = [int]$sh.Id; t = (([string]$tr.Text) -replace "[`r`v]", "`n")
          x = [Math]::Round($sh.Left / $W * 100, 4); y = [Math]::Round($sh.Top / $H * 100, 4)
          w = [Math]::Round($sh.Width / $W * 100, 4); h = [Math]::Round($sh.Height / $H * 100, 4)
          f = [Math]::Round($size / $W * 100, 4); al = $al; font = [string]$tr.Characters(1, 1).Font.Name
          b = ([int]$tr.Characters(1, 1).Font.Bold -eq -1); i = ([int]$tr.Characters(1, 1).Font.Italic -eq -1)
          color = ('#{0:x2}{1:x2}{2:x2}' -f ($rgb -band 255), (($rgb -shr 8) -band 255), (($rgb -shr 16) -band 255))
          va = $(if ($tf.VerticalAnchor -eq 3) { 'middle' } elseif ($tf.VerticalAnchor -eq 4) { 'bottom' } else { 'top' })
          ml = [Math]::Round($tf.MarginLeft / $W * 100, 4); mr = [Math]::Round($tf.MarginRight / $W * 100, 4)
          mt = [Math]::Round($tf.MarginTop / $W * 100, 4); mb = [Math]::Round($tf.MarginBottom / $W * 100, 4)
          ls = $sp; rot = [double]$sh.Rotation; wrap = [bool]$tf.WordWrap; bullet = $bullet
        }
        $blank += $sh
      }
      $m.boxes = $boxes
      if ($blank.Count) {
        # Same slide without its texts: the panel draws them as live boxes over this picture.
        # (Private work copy, already saved: nothing of this reaches the user's file.)
        foreach ($sh in $blank) {
          $keep = @($sh.Left, $sh.Top, $sh.Width, $sh.Height)
          try { $sh.TextFrame.AutoSize = 0 } catch {}
          $sh.TextFrame2.TextRange.Font.Fill.Transparency = 1
          try { $sh.TextFrame2.TextRange.Font.Line.Visible = 0 } catch {}
          try { $sh.TextFrame2.TextRange.Font.Shadow.Visible = 0 } catch {}
          try { $sh.TextFrame.TextRange.ParagraphFormat.Bullet.Visible = 0 } catch {}
          Set-Box $sh $keep[0] $keep[1] $keep[2] $keep[3]
        }
        $sl.Export((Join-Path $a.outDir "s$sid.bg.png"), 'PNG', $pw, $ph)
        $m.bg = $true
      }
    }
    $slides += $m
  }
  $out = [ordered]@{ ok = $true; ar = [Math]::Round($W / $H, 6); slides = $slides }
  [IO.File]::WriteAllText((Join-Path $a.outDir 'meta.json'), ($out | ConvertTo-Json -Depth 8 -Compress), $enc)
} catch {
  $msg = $_.Exception.Message + ' @' + $_.InvocationInfo.ScriptLineNumber
  [IO.File]::WriteAllText((Join-Path $a.outDir 'meta.json'), (@{ ok = $false; error = $msg } | ConvertTo-Json -Compress), $enc)
} finally {
  if ($pres) { try { $pres.Saved = -1; $pres.Close() } catch {} }
  if ($app) {
    # Never close a PowerPoint the user had open.
    try { if (-not $hadPpt -and $app.Presentations.Count -eq 0) { $app.Quit() } } catch {}
    [void][Runtime.InteropServices.Marshal]::ReleaseComObject($app)
  }
  [GC]::Collect(); [GC]::WaitForPendingFinalizers()
}
