import urllib.request
req = urllib.request.Request('https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg', headers={'User-Agent': 'Mozilla/5.0'})
with urllib.request.urlopen(req) as response, open('frontend/public/f1-logo.svg', 'wb') as out_file:
    out_file.write(response.read())
