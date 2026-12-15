const api = 'http://piston:2000/api/v2'
async function request(path, options) {
  const response = await fetch(api + path, options)
  if (!response.ok) throw new Error(path + ' returned ' + response.status)
  return response.json()
}
for (const [language, version] of [['java', '15.0.2'], ['python', '3.12.0']]) {
  const installed = async () => (await request('/runtimes')).some(r => r.language === language && r.version === version)
  if (!(await installed())) {
    console.log('Installing', language, version)
    await request('/packages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, version })
    })
    if (!(await installed())) throw new Error('Runtime unavailable: ' + language)
  }
  console.log(language, version, 'ready')
}
