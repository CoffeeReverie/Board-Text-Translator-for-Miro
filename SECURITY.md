# Security

Do not commit API keys, OAuth tokens, exported board text, translation files,
server logs, SSH keys, cloud credentials, or `.env` files to this repository.

The app sends selected board text to the AI provider configured by the user
when direct translation is used. Provider settings and API keys are stored in
the local browser/Miro app environment.

For production deployments, restrict logs so they do not capture board text,
translation payloads, API keys, OAuth data, or provider credentials.
