// Minimal local SMTP sink. Never forwards messages or persists credentials.
const net = require('node:net');
const { once } = require('node:events');

function bodyOf(message) {
  const split = message.indexOf('\r\n\r\n');
  const headers = message.slice(0, split);
  let content = message.slice(split + 4);
  if (/Content-Transfer-Encoding:\s*base64/i.test(headers))
    content = Buffer.from(content, 'base64').toString();
  if (/Content-Transfer-Encoding:\s*quoted-printable/i.test(headers))
    content = content
      .replace(/=\r?\n/g, '')
      .replace(/=([a-f\d]{2})/gi, (_, n) => String.fromCharCode(parseInt(n, 16)));
  return content.replace(/\r/g, '');
}

module.exports = async function inbox() {
  const messages = [];
  const sockets = new Set();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    socket.setEncoding('utf8');
    socket.setTimeout(15000, () => socket.destroy());
    let pending = '',
      to,
      content;
    socket.write('220 localhost ESMTP\r\n');
    socket.on('data', (part) => {
      pending += part;
      if (pending.length + (content?.length || 0) > 1024 * 1024) return socket.destroy();
      let i;
      while ((i = pending.indexOf('\r\n')) >= 0) {
        const line = pending.slice(0, i);
        pending = pending.slice(i + 2);
        if (content !== undefined) {
          if (line !== '.') {
            content += line.replace(/^\.\./, '.') + '\r\n';
            continue;
          }
          messages.push({ to, body: bodyOf(content) });
          to = content = undefined;
        } else if (/^RCPT TO:/i.test(line)) {
          to = line.match(/<([^<> ]+@example\.test)>/i)?.[1];
          if (!to) {
            socket.write('550 Test recipients only\r\n');
            continue;
          }
        } else if (line === 'DATA' && to) {
          content = '';
          socket.write('354 Send message\r\n');
          continue;
        } else if (line === 'QUIT') return socket.end('221 Goodbye\r\n');
        else if (line === 'RSET') to = undefined;
        else if (!/^(EHLO |HELO |MAIL FROM:|NOOP)/i.test(line)) {
          socket.write('502 Unsupported command\r\n');
          continue;
        }
        socket.write('250 localhost\r\n');
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    port: server.address().port,
    take(to, regex) {
      const index = messages.findIndex((m) => m.to === to && regex.test(m.body));
      if (index < 0) throw Error('Expected a local email for ' + to);
      return messages.splice(index, 1)[0].body.match(regex)[1];
    },
    close() {
      for (const socket of sockets) socket.destroy();
      server.close();
    },
  };
};
