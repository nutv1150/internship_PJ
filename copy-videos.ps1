# วิธีใช้: เปิด PowerShell ในโฟลเดอร์ gymworkout (ที่มี index.html) แล้วรัน
#   .\copy-videos.ps1 -Pack "C:\Users\VICTUS\Downloads\Free Exercise Pack-20261210T074450Z-1-001\Free Exercise Pack"
# สคริปต์คัดลอกเฉพาะ 22 คลิปที่แอปใช้ ตั้งชื่อให้ตรง และบีบขนาดให้เล็กลงถ้าเครื่องมี ffmpeg
param([Parameter(Mandatory=$true)][string]$Pack)
$map = [ordered]@{
  'Bodyweight\Legs\Air Squat.mp4'                         = 'Air_Squat.mp4'
  'Dumbbell\Back\Dumbbell Bent Over Row.mp4'              = 'Dumbbell_Bent_Over_Row.mp4'
  'Bodyweight\Chest\Regular Push Up.mp4'                  = 'Regular_Push_Up.mp4'
  'Dumbbell\Chest\Dumbbell Bench Press.mp4'               = 'Dumbbell_Bench_Press.mp4'
  'Cable Machine\Back\Cable Pulldown.mp4'                 = 'Cable_Pulldown.mp4'
  'Dumbbell\Shoulders\Dumbbell Seated Shoulders Press.mp4'= 'Dumbbell_Seated_Shoulders_Press.mp4'
  'Dumbbell\Bicep\Alternating Bicep Curl.mp4'             = 'Alternating_Bicep_Curl.mp4'
  'Dumbbell\Tricep\Dumbbell Standing Tricep Extension.mp4'= 'Dumbbell_Standing_Tricep_Extension.mp4'
  'Dumbbell\Legs\Dumbbell Romanian Deadlift.mp4'          = 'Dumbbell_Romanian_Deadlift.mp4'
  'Bodyweight\Legs\Calf Raise.mp4'                        = 'Calf_Raise.mp4'
  'Bodyweight\ABS\Dead Bug.mp4'                           = 'Dead_Bug.mp4'
  'Stretching\Upper Body\Doorway Chest Stretch.mp4'       = 'Doorway_Chest_Stretch.mp4'
  'Stretching\Upper Body\Rear Deltoid Stretch.mp4'        = 'Rear_Deltoid_Stretch.mp4'
  'Dumbbell\Shoulders\Dumbbell Leaning Lateral Raise.mp4' = 'Dumbbell_Leaning_Lateral_Raise.mp4'
  'Dumbbell\Legs\Dumbbell Squat.mp4' = 'Dumbbell_Squat.mp4'
  'Bodyweight\Legs\Split Squat.mp4' = 'Split_Squat.mp4'
  'Resistance Band\Legs\Band Glute Bridge.mp4' = 'Band_Glute_Bridge.mp4'
  'Stretching\Lower Body\Standing Quadricep Stretch.mp4' = 'Standing_Quadricep_Stretch.mp4'
  'Stretching\Lower Body\Kneeling Hamstring Stretch.mp4' = 'Kneeling_Hamstring_Stretch.mp4'
  'Stretching\Lower Body\Lying Glute Stretch.mp4' = 'Lying_Glute_Stretch.mp4'
  'Stretching\Lower Body\Lunging Calf Stretch.mp4' = 'Lunging_Calf_Stretch.mp4'
  'Stretching\Upper Body\Child_s Pose Back Stretch.mp4' = 'Child_Pose_Back_Stretch.mp4'
}
$dest = Join-Path $PSScriptRoot 'assets\videos'
New-Item -ItemType Directory -Force $dest | Out-Null
$ff = Get-Command ffmpeg -ErrorAction SilentlyContinue
foreach ($k in $map.Keys) {
  $src = Join-Path $Pack $k
  $out = Join-Path $dest $map[$k]
  if (-not (Test-Path -LiteralPath $src)) { Write-Host "ไม่พบ: $k" -ForegroundColor Yellow; continue }
  if ($ff) { & ffmpeg -loglevel error -y -i $src -an -vf "scale=-2:480" -c:v libx264 -crf 28 -preset veryfast -movflags +faststart $out }
  else { Copy-Item -LiteralPath $src $out -Force }
  Write-Host "ok: $($map[$k])"
}
if (-not $ff) { Write-Host "ไม่พบ ffmpeg จึงคัดลอกไฟล์เดิมโดยไม่บีบขนาด" -ForegroundColor Yellow }
