# Isolated Static Analysis Worker Image for CodeGuard AI
# Never executes uploaded source code; runs static analyzers in non-root, no-network mode.

FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONUTF8=1 \
    PIP_NO_CACHE_DIR=1

# Install Node.js (for ESLint) and clean apt cache
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    gnupg \
    && mkdir -p /etc/apt/keyrings \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && apt-get purge -y curl gnupg \
    && apt-get autoremove -y \
    && rm -rf /var/lib/apt/lists/*

# Create unprivileged analyzer user
RUN useradd --create-home --shell /usr/sbin/nologin analyzer

WORKDIR /worker

# Install pinned Python static-analysis tools
RUN pip install --no-cache-dir \
    pylint>=3.3,<5.0 \
    bandit>=1.8,<2.0 \
    semgrep>=1.90,<2.0

# Install pinned ESLint dependencies
COPY package.json /worker/package.json
RUN npm install --omit=dev

# Copy pinned analyzer configurations & offline Semgrep rules
COPY configs /worker/configs

RUN chown -R analyzer:analyzer /worker

USER analyzer

# Default entrypoint stays idle; invoked per-analysis with --network=none --read-only
CMD ["python", "-c", "print('CodeGuard AI isolated analyzer worker ready')"]
