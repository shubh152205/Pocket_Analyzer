import { NextRequest, NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';

const execFileAsync = promisify(execFile);

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const useDefault = formData.get('useDefault') === 'true';
    let file = formData.get('file') as File | null;
    
    if (!file && !useDefault) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const rulesStr = formData.get('rules') as string;
    let rules: any = { ips: [], apps: [], domains: [] };
    if (rulesStr) {
      try { rules = JSON.parse(rulesStr); } catch (e) {}
    }

    // Create a temp directory if it doesn't exist
    const tmpDir = path.join(process.cwd(), 'tmp');
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }

    const id = crypto.randomUUID();
    let inputFilePath = '';
    const outputFilePath = path.join(tmpDir, `${id}_out.pcap`);

    if (useDefault) {
      const possiblePaths = [
        path.join(process.cwd(), '../test_dpi.pcap'),
        path.join(process.cwd(), 'test_dpi.pcap'),
        path.join(process.cwd(), 'frontend/test_dpi.pcap')
      ];
      
      for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
          inputFilePath = p;
          break;
        }
      }

      if (!inputFilePath) {
        return NextResponse.json({ 
          error: 'Default test_dpi.pcap not found.',
          debug: { cwd: process.cwd(), checked: possiblePaths }
        }, { status: 404 });
      }
    } else if (file) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      inputFilePath = path.join(tmpDir, `${id}_in.pcap`);
      await writeFile(inputFilePath, buffer);
    }

    // Prepare arguments
    // dpi_engine <input.pcap> <output.pcap> [options]
    // Options: --block-ip <ip> --block-app <app> --block-domain <dom>
    const args = [inputFilePath, outputFilePath];
    
    if (rules.ips) {
      for (const ip of rules.ips) { args.push('--block-ip', ip); }
    }
    if (rules.apps) {
      for (const app of rules.apps) { args.push('--block-app', app); }
    }
    if (rules.domains) {
      for (const domain of rules.domains) { args.push('--block-domain', domain); }
    }

    // Determine the path to dpi_engine
    const enginePath = path.join(process.cwd(), '../dpi_engine');

    // Run the engine
    let stdout = '';
    let stderr = '';
    try {
      const { stdout: out, stderr: err } = await execFileAsync(enginePath, args);
      stdout = out;
      stderr = err;
    } catch (error: any) {
      stdout = error.stdout || '';
      stderr = error.stderr || '';
      // It might exit with a non-zero status if something failed, or it might just be the way it works.
      // We'll continue if we got output.
      if (!stdout) {
         return NextResponse.json({ error: 'Failed to run DPI engine', details: error.message }, { status: 500 });
      }
    }

    // Parse the output
    const report = {
      totalPackets: 0,
      forwarded: 0,
      dropped: 0,
      activeFlows: 0,
      apps: [] as { name: string, count: number, percentage: string }[],
      detected: [] as { domain: string, app: string }[],
      blocked: [] as string[],
      stdout
    };

    const lines = stdout.split('\n');
    let parsingApps = false;
    let parsingDetected = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      if (line.startsWith('[BLOCKED]')) {
        report.blocked.push(line.substring(10).trim());
      }
      
      const totalMatch = line.match(/Total Packets:\s+(\d+)/);
      if (totalMatch) report.totalPackets = parseInt(totalMatch[1]);
      
      const fwdMatch = line.match(/Forwarded:\s+(\d+)/);
      if (fwdMatch) report.forwarded = parseInt(fwdMatch[1]);
      
      const dropMatch = line.match(/Dropped:\s+(\d+)/);
      if (dropMatch) report.dropped = parseInt(dropMatch[1]);
      
      const flowsMatch = line.match(/Active Flows:\s+(\d+)/);
      if (flowsMatch) report.activeFlows = parseInt(flowsMatch[1]);

      if (line.includes('APPLICATION BREAKDOWN')) {
        parsingApps = true;
        continue;
      }
      if (parsingApps && line.startsWith('╠═')) continue;
      if (parsingApps && line.startsWith('╚═')) {
        parsingApps = false;
        continue;
      }
      
      if (parsingApps && line.startsWith('║') && !line.includes('APPLICATION BREAKDOWN')) {
        // e.g. ║ HTTPS                 100 66.7% #############  ║
        // extract name, count, percentage
        const parts = line.replace(/║/g, '').trim().split(/\s+/);
        if (parts.length >= 3) {
           const pctIndex = parts.findIndex(p => p.includes('%'));
           if (pctIndex >= 2) {
             const name = parts.slice(0, pctIndex - 1).join(' ');
             const count = parseInt(parts[pctIndex - 1]);
             const pct = parts[pctIndex];
             report.apps.push({ name, count, percentage: pct });
           }
        }
      }

      if (line.includes('[Detected Applications/Domains]')) {
        parsingDetected = true;
        continue;
      }

      if (parsingDetected && line.startsWith('-')) {
        const parts = line.substring(1).split('->');
        if (parts.length === 2) {
          report.detected.push({
            domain: parts[0].trim(),
            app: parts[1].trim()
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      report,
      downloadId: id
    });

  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
