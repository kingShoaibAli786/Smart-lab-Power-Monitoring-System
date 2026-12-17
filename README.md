# Smart Computer Lab Power Monitoring System

A **Parallel and Distributed Computing (PDC)** project that monitors the power use of many lab computers at the same time, processes the readings in parallel, shows them on a live dashboard, and saves energy by detecting idle machines.

## Group Members

- Shoaib Ali
- Adeel Mustafa
- Ahsan Ali
- Mumtaz Ali

## Problem

Computer labs have dozens of PCs that are often left on and idle. Electricity is wasted, nobody can see per-machine usage, and manual checking does not scale or give real-time data.

## Features

- Collects power and usage data from many nodes at once (real sensors or simulated PCs)
- Publish-subscribe messaging using MQTT
- Parallel processing with a worker pool (map-reduce style energy aggregation)
- Time-series storage and a live dashboard (power, kWh, cost, node status)
- Idle PC detection (for example, no activity for 15 minutes) and power spike alerts
- Telegram or email alerts
- Relay control to switch off idle sockets (optional hardware)
- Heartbeat-based fault detection (silent nodes are marked offline)
- Benchmarks for speedup with 1, 2, 4, 8 workers and scalability with 10, 100, 1000 simulated nodes

## Architecture

```
[Lab PC agents]   ──┐
[ESP32 + PZEM]    ──┤
                    ├──► MQTT Broker ──► Parallel Workers ──► Database ──► Dashboard
[Simulated nodes] ──┘    (Mosquitto)     (multiprocessing)    (InfluxDB/    (Grafana/
                                                │               SQLite)      Flask)
                                                └──► Alerts + Relay control
```

| Layer | Technology |
|---|---|
| Nodes | Python agent (`psutil`, `nvidia-smi`), ESP32 + PZEM-004T |
| Messaging | MQTT (Mosquitto, `paho-mqtt`) |
| Processing | Python `multiprocessing` / `concurrent.futures` (optional: `mpi4py`, Dask) |
| Storage | InfluxDB or SQLite |
| Dashboard | Grafana or Flask |
| Alerts | Telegram Bot API or SMTP email |

## PDC Concepts Used

- Distributed nodes and client-server model
- Publish-subscribe messaging
- Parallelism with a worker pool
- Map-reduce (map: energy per PC, reduce: totals per lab, hour, day)
- Load balancing using a shared queue
- Synchronization with queues and locks
- Fault tolerance with heartbeats
- Scalability testing and Amdahl's law

## Suggested Project Structure

Adjust this to match your actual repository.

```
smart-lab-power-monitor/
├── agent/            # node agent: reads or simulates power data and publishes to MQTT
├── simulator/        # creates many virtual nodes for scalability tests
├── server/           # MQTT consumer and parallel worker pool
├── storage/          # database setup and queries
├── dashboard/        # Grafana config or Flask app
├── alerts/           # Telegram / email alerts and relay control
├── benchmarks/       # serial vs parallel timing scripts and results
├── docs/             # report and presentation
├── requirements.txt
└── README.md
```

## Requirements

- Python 3.9 or newer
- Mosquitto MQTT broker
- InfluxDB or SQLite
- Grafana (or Flask) for the dashboard
- Optional hardware: ESP32, PZEM-004T meter, relay module

## Installation

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/smart-lab-power-monitor.git
cd smart-lab-power-monitor

# 2. Create a virtual environment and install dependencies
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install paho-mqtt psutil flask
# or: pip install -r requirements.txt

# 3. Install and start the MQTT broker (Ubuntu example)
sudo apt install mosquitto mosquitto-clients
sudo systemctl start mosquitto
```

## Usage

Run each part in its own terminal. The file names below are examples; use the names in your repository.

```bash
# Start the parallel worker server
python server/main.py --workers 4

# Start an agent on a lab PC
python agent/agent.py --node-id pc01 --broker <server-ip>

# Or simulate 100 virtual nodes
python simulator/simulate.py --nodes 100 --broker <server-ip>

# Start the dashboard
python dashboard/app.py
```

Then open the dashboard in your browser (for example `http://localhost:5000` for Flask or `http://localhost:3000` for Grafana).

### MQTT topics

| Topic | Purpose |
|---|---|
| `lab/<node_id>/power` | Power and usage readings (JSON) |
| `lab/<node_id>/heartbeat` | Node alive signal |
| `lab/<node_id>/control` | Commands such as relay on/off |

Example message:

```json
{"node": "pc01", "timestamp": "2026-12-18T10:30:00Z", "power_w": 85.4, "cpu": 12.5, "gpu": 3.0}
```

## Performance Evaluation

Speedup is `T1 / Tp`, where `T1` is the time with one worker and `Tp` the time with `p` workers. Add your measured results here.

| Workers | Time (s) | Speedup | Efficiency |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 4 | | | |
| 8 | | | |

| Simulated nodes | Messages per second | Average delay |
|---|---|---|
| 10 | | |
| 100 | | |
| 1000 | | |

## Safety Note

Mains electricity is dangerous. Any installation that touches wiring, such as meters or relays on a circuit, must be done by a qualified electrician. Warn users on screen before switching off a PC automatically so they do not lose unsaved work.

## Future Work

- Machine-learning prediction of lab power demand
- Mobile app for administrators
- Cloud deployment and multi-lab support
- Clustered MQTT broker for higher reliability

## License

Add a license for your repository, for example the [MIT License](https://opensource.org/license/mit).

## Acknowledgements

Course: Parallel and Distributed Computing. 
