"""Generate the UI registry and endpoint index from Springdoc and controller annotations."""
import json, re, sys
from pathlib import Path

root = Path('../backend/src/main/java/com/infobeans/ibnextstep')
doc = json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
doc.pop('servers', None)
schemas = doc['components']['schemas']
roles = ['ADMIN','TRAINER','STUDENT','HR']
rules = {}
for file in (root/'readiness').glob('*Controller.java'):
    source = file.read_text(encoding='utf8')
    for route, expr in re.findall(r'@\w+Mapping\("([^"]+)"\)\s*@PreAuthorize\("([^"]+)"',source):
        rules['/api/readiness'+route] = re.findall("'([A-Z]+)'",expr)
def schema_name(obj):
    return obj.get('$ref','').split('/')[-1] or json.dumps(obj,separators=(',',':'))
lines = ['# IBNextStep API and screen index','','See [OpenAPI](openapi.json) for all fields, required parameters, validation and nested response types. Screen paths under /work are relative to the signed-in role prefix. Access reflects controller restrictions. Ownership, enrolment and lifecycle restrictions are enforced by services. A mapping is not a live test result.','','Method | Path | Access | Screen | Parameters | Body | Success response','---|---|---|---|---|---|---']
ops=[]
for full,verbs in sorted(doc['paths'].items()):
    path=full.removeprefix('/api')
    prefix,*parts=path.strip('/').split('/')
    group=parts[0] if prefix.upper() in roles else prefix
    if group=='students': group='resumes'
    if group=='placements' and prefix=='admin': group='placement-analytics'
    if group=='notifications' and prefix=='admin': group='announcements'
    public=prefix in ['auth','health'] or '/verify/' in path
    allowed=rules.get(full,[prefix.upper()] if prefix.upper() in roles else roles)
    if prefix=='readiness' and not public: assert full in rules
    for verb,op in verbs.items():
        params=op.get('parameters',[])
        mime,media=next(iter(op.get('requestBody',{}).get('content',{}).items()),('',{}))
        body=media.get('schema')
        res=next(iter(op['responses'].values()))
        out=next(iter(res.get('content',{}).values()),{}).get('schema',{})
        screen={'auth':'/login','health':'/health','push':'/settings','profile':'/profile'}.get(group,'/work/'+group)
        if '/verify/' in path: screen='/verify'
        if 'change-password' in path: screen='/settings'
        if group=='dashboard': screen='/dashboard'
        if path=='/trainer/batches/stats': screen+=' + /trainer/dashboard'
        if path=='/auth/logout': screen='Account menu'
        if group=='placement-analytics': screen+=' + /admin/placement-analytics'
        if prefix.upper() in roles and screen.startswith('/work/'): screen='/'+prefix+screen
        if path=='/admin/notifications': screen+=' + /admin/notifications'
        if group=='options':screen={'admin':'/admin/work/readiness','student':'/student/work/readiness','hr':'/hr/work/applications'}[prefix]
        if group=='users': screen+=' + /admin/students'
        label=', '.join(p['in']+' '+p['name']+(' *' if p.get('required') else '') for p in params)
        lines.append(' | '.join([verb.upper(),full,'Public' if public else ', '.join(allowed),screen,label or '—',mime+' '+schema_name(body) if body else '—',schema_name(out)]))
        ops.append(dict(path=path,method=verb,id=op['operationId'],group=group,roles=allowed,params=params,body=body,mime=mime))
Path('docs/openapi.json').write_text(json.dumps(doc,indent=2),encoding='utf8')
Path('docs/ENDPOINTS.md').write_text('\n'.join(lines)+'\n',encoding='utf8')
# The assignment endpoints deserialize string multipart parts manually.
for op in ops:
    if op['path']=='/trainer/study-materials' and op['method']=='post':
        op['body']['properties']['data']={'$ref':'#/components/schemas/StudyMaterialRequest'}
    if 'multipart' not in op['mime'] or 'assignments' not in op['path']: continue
    data=op['body']['properties']
    string={'type':'string'}
    if 'student/' in op['path']:
        data['data']={'type':'object','required':['answers'],'properties':{'answers':{'type':'array','items':{'type':'object','properties':{'questionId':string,'textAnswer':string}}}}}
    else:
        props={k:v for k,v in schemas['StudyMaterialRequest']['properties'].items() if k in 'title description courseId module topic skillType difficultyLevel batchIds publishOption scheduledAt'.split()}
        props.update(dueDate={'type':'string','format':'date-time'},questions={'type':'array','items':{'type':'object','required':['questionText'],'properties':{'id':string,'questionText':string}}})
        data['data']={'type':'object','properties':props,'required':['title','courseId','dueDate','batchIds']}
needed={}
def collect(x):
    if isinstance(x,dict):
        if '$ref' in x:
            name=schema_name(x)
            if name not in needed:
                needed[name]=schemas[name]
                collect(needed[name])
        for val in x.values(): collect(val)
    if isinstance(x,list):
        for val in x: collect(val)
collect(ops)
properties = Path('../backend/src/main/resources/application.properties').read_text(encoding='utf8')
threshold = int(re.search(r'^app\.resume\.ai\.approval-threshold=(\d+)',properties,re.M)[1])
Path('src/api/catalog.json').write_text(json.dumps(dict(ops=ops,schemas=needed,threshold=threshold),indent=2),encoding='utf8')
print(len(ops),len(needed),sorted({o['group'] for o in ops}))
