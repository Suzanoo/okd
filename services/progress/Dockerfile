FROM python:3.12-slim
WORKDIR /app
COPY vendor vendor
COPY requirements.txt constraints.txt ./
RUN echo "50e1a1196f9828295d30353004a4cabba9930a7341cff088931289342ba97250  vendor/progress_studio-2.3.0-py3-none-any.whl" | sha256sum -c - && pip install --no-cache-dir -r requirements.txt && useradd --uid 10001 --create-home studio
COPY *.py ./
USER studio
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--no-access-log", "--limit-concurrency", "8"]
