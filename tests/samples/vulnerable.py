"""Sample vulnerable Python file for static analysis testing (never executed)."""

import subprocess
import pickle
import os

SECRET_API_KEY = "sk_live_hardcoded_secret_12345"


def run_user_command(user_input):
    subprocess.call("echo " + user_input, shell=True)
    eval(user_input)


def load_data(raw_bytes):
    return pickle.loads(raw_bytes)
