FROM python:3.14-slim

WORKDIR /app


RUN pip install --no-cache-dir flask==3.1.3 pandas==3.1.2 numpy==2.5.5 scikit-learn==1.10.0

COPY app.py monitoring.py model.pkl ./
COPY templates ./templates
COPY static ./static
EXPOSE 5000

CMD ["flask", "--app", "app", "run", "--host", "0.0.0.0", "--port", "5000"]
