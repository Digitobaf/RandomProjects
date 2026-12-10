"""Importer regression checks, including optional original video and no-overwrite behavior."""
from pathlib import Path
import json,shutil,subprocess,tempfile,zipfile
repo=Path(__file__).resolve().parents[2]
sources=[str(p)for p in Path('/workspace/attachments').glob('*/*.zip') if p.name in ['gfarm_part1_sprites.zip','gfarm_part2_sound_title.zip','gfarm_part3_ui.zip']]
sources.append('/workspace/attachments/d9fb4074-889a-4c4a-a568-edc6683b0606/codex_handoff_hm_gratitude.zip')
with tempfile.TemporaryDirectory(prefix='outdoor-import-',dir='/tmp')as t:
 root=Path(t)
 with zipfile.ZipFile(repo/'previews/Gratitude-Farm-Outdoor-Mockup-Code.zip')as z:z.extractall(root)
 def run(args,okay=True):
  code="import {buildOutdoor} from './tools/gratitude-farm/build-outdoor.mjs';console.log(JSON.stringify(buildOutdoor(process.cwd(),"+json.dumps(args)+")));"
  p=subprocess.run(['node','--input-type=module','-e',code],cwd=root,text=True,capture_output=True)
  assert (p.returncode==0)==okay,(p.stdout,p.stderr)
  return json.loads(p.stdout.strip().splitlines()[-1])if okay else p
 output=root/'Gratitude-Farm-Outdoor-Mockup.html'
 run({'sources':[],'search':False},False)
 assert not output.exists()
 result=run({'sources':sources,'search':False})
 assert not result['originalTitlePresent'] and not result['dogPresent'] and not result['horsePresent']
 compiled=output.read_text()
 expected=Path('/workspace/gratitude-outdoor-mockup/Gratitude-Farm-Outdoor-Mockup.html').read_text()
 def data(h):return json.loads(h.split('const DATA=',1)[1].split(';</script>',1)[0])
 assert data(compiled)==data(expected)
 assert not run({'sources':sources,'search':False})['changed']
 output.write_text('existing owner file')
 run({'sources':sources,'search':False},False)
 assert output.read_text()=='existing owner file'
 output.unlink()
 shutil.copy2('/tmp/title-playback-test.mp4',root/'original-title.mp4')
 result=run({'sources':sources,'search':False})
 assert result['originalTitlePresent']
 assert data(output.read_text())['titleVideo'].startswith('data:video/mp4;base64,')
 assert all(x not in compiled for x in ['title_theme.ogg','brush_stroke.ogg'])
 print(json.dumps({'missingSourcesStopBeforeWrite':True,'compiledDataMatchesReviewedPreview':True,'identicalRebuildSafe':True,'differentExistingHTMLPreserved':True,'originalMP4ImportedLocally':True,'rejectedReconstructedMusicExcluded':True,'originalDogHorseNotInvented':True}))
