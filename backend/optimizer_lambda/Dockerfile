FROM public.ecr.aws/lambda/python:3.12

COPY optimizer/pyproject.toml /tmp/optimizer/pyproject.toml
COPY optimizer/src/ /tmp/optimizer/src/
RUN pip install --no-cache-dir --target "${LAMBDA_TASK_ROOT}" \
    /tmp/optimizer pydantic==2.14.4 python-dateutil==2.9.0.post0
COPY backend/optimizer_lambda/handler.py ${LAMBDA_TASK_ROOT}/optimizer_handler.py

CMD ["optimizer_handler.handler"]
