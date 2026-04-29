import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'No id provided' }, { status: 400 });
  }

  const filePath = path.join(process.cwd(), 'tmp', `${id}_out.pcap`);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const stat = fs.statSync(filePath);
  const file = fs.readFileSync(filePath);

  const response = new NextResponse(file, {
    headers: {
      'Content-Disposition': `attachment; filename="filtered_${id.substring(0, 8)}.pcap"`,
      'Content-Type': 'application/vnd.tcpdump.pcap',
      'Content-Length': stat.size.toString(),
    },
  });

  return response;
}
