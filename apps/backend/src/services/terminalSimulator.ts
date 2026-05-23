export const terminalScenarios = [
  {
    id: "dns-outage",
    title: "DNS Resolution Failure",
    objective: "The client can ping an IP address but cannot resolve intranet names.",
    expectedCommands: ["ipconfig /all", "nslookup intranet.example.com", "ping 10.10.20.15"]
  },
  {
    id: "default-route",
    title: "Missing Default Route",
    objective: "A branch router reaches local networks but cannot reach the internet.",
    expectedCommands: ["route print", "tracert 8.8.8.8", "ping 8.8.8.8"]
  },
  {
    id: "port-scan",
    title: "Blocked Service Port",
    objective: "A web server responds to ping but HTTPS fails.",
    expectedCommands: ["nmap -p 443 web01", "netstat -ano", "tcpdump port 443"]
  }
];

export function runTerminalCommand(scenarioId: string, rawCommand: string) {
  const command = rawCommand.trim().toLowerCase();
  const scenario = terminalScenarios.find((item) => item.id === scenarioId) ?? terminalScenarios[0];

  if (scenario.id === "dns-outage") {
    if (command.startsWith("ipconfig")) {
      return output("Windows IP Configuration\n\nDNS Servers . . . . . . . . . . . : 10.10.20.53\nDefault Gateway . . . . . . . . . : 10.10.20.1", true);
    }
    if (command.startsWith("nslookup")) {
      return output("Server:  dns01.example.com\nAddress: 10.10.20.53\n\n*** dns01.example.com can't find intranet.example.com: Non-existent domain", true);
    }
    if (command.startsWith("ping 10.10.20.15")) {
      return output("Reply from 10.10.20.15: bytes=32 time=2ms TTL=63", true);
    }
  }

  if (scenario.id === "default-route") {
    if (command.startsWith("route") || command.startsWith("netstat -r")) {
      return output("IPv4 Route Table\n10.40.10.0/24 On-link\n10.40.20.0/24 On-link\n172.16.0.0/16 172.16.1.1\n\nNo 0.0.0.0/0 route present.", true);
    }
    if (command.startsWith("tracert") || command.startsWith("traceroute")) {
      return output("1  branch-router\n2  * * * Request timed out.", true);
    }
  }

  if (scenario.id === "port-scan") {
    if (command.startsWith("nmap")) {
      return output("PORT    STATE    SERVICE\n443/tcp filtered https\n80/tcp  open     http", true);
    }
    if (command.startsWith("tcpdump")) {
      return output("IP client.51844 > web01.443: Flags [S]\nIP client.51845 > web01.443: Flags [S]\nNo SYN-ACK returned.", true);
    }
    if (command.startsWith("netstat")) {
      return output("TCP 0.0.0.0:80 LISTENING\nTCP 0.0.0.0:443 LISTENING", true);
    }
  }

  return output(`${rawCommand}: command ran, but it did not directly advance this scenario.\nTry one of: ${scenario.expectedCommands.join(", ")}`, false);
}

function output(text: string, useful: boolean) {
  return {
    output: text,
    useful,
    points: useful ? 1 : 0,
    hint: useful ? "Good diagnostic step." : "Choose a command that tests the current hypothesis."
  };
}
