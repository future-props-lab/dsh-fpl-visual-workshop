# Required provider endpoint

`GET /v1/visual-workshop/projects/{project_id}/nodes/{node_id}/outputs/{output_id}/preview`

Authenticate using the same plugin bearer credential as other Visual Workshop operations. The provider verifies current account, project, node and output ownership via its existing output-read operation, then reads the associated asset using authenticated public component HTTP. The connector cannot supply an arbitrary asset URL or filesystem path.

Only image outputs are supported. Return `image/jpeg`, at most 1024 pixels per dimension with aspect ratio preserved, no EXIF metadata, and `Cache-Control: no-store`. Source files over 32 MiB, images over 40 million pixels and unsupported decodes are rejected. Preview is display-only and never changes the retained source.

Errors retain existing 401/403/404 account and ownership semantics; 422 indicates non-image or unsupported decoding, and 413 indicates an oversized source. No bearer credential appears in image URLs or tool results. The connector saves the returned bytes through Harness `attachments.saveImage` and emits a durable image block.

This endpoint is an additive provider change and must ship with Visual Workshop before preview works. Other tool schemas are generated from the provider's public OpenAPI and validated with Ajv before dispatch and after successful response.
