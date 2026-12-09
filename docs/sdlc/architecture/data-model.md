# Data Model

<!-- sdlc:auto:start entities -->
### users

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| email | citext | False | — | False |
| display_name | text | False | — | True |
| password_hash | text | False | — | True |
| auth_provider | text | False | — | False |
| entra_oid | text | False | — | True |
| is_admin | boolean | False | — | False |
| is_active | boolean | False | — | False |
| created_at | timestamptz | False | — | False |

### role_teams

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| name | text | False | — | False |
| description | text | False | — | True |

### user_role_teams

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| user_id | uuid | True | users.id | False |
| role_team_id | uuid | True | role_teams.id | False |

### sessions

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| user_id | uuid | False | users.id | False |
| token_hash | text | False | — | False |
| created_at | timestamptz | False | — | False |
| last_active_at | timestamptz | False | — | False |
| expires_at | timestamptz | False | — | False |
| revoked_at | timestamptz | False | — | True |

### documents

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| name | text | False | — | False |
| original_filename | text | False | — | False |
| file_type | text | False | — | False |
| s3_key | text | False | — | False |
| status | text | False | — | False |
| version | integer | False | — | False |
| error_message | text | False | — | True |
| uploaded_by | uuid | False | users.id | False |
| upload_date | timestamptz | False | — | False |

### document_role_teams

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| document_id | uuid | True | documents.id | False |
| role_team_id | uuid | True | role_teams.id | False |

### document_chunks

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| document_id | uuid | False | documents.id | False |
| chunk_index | integer | False | — | False |
| section | text | False | — | True |
| content | text | False | — | False |
| embedding | vector(1536) | False | — | False |
| created_at | timestamptz | False | — | False |

### conversations

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| user_id | uuid | False | users.id | False |
| title | text | False | — | True |
| created_at | timestamptz | False | — | False |

### messages

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| conversation_id | uuid | False | conversations.id | False |
| role | text | False | — | False |
| content | text | False | — | False |
| created_at | timestamptz | False | — | False |

### message_citations

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| message_id | uuid | False | messages.id | False |
| document_id | uuid | False | documents.id | False |
| chunk_id | uuid | False | document_chunks.id | True |
| section | text | False | — | True |

### audit_logs

| Field | Type | PK | FK | Nullable |
|---|---|---|---|---|
| id | uuid | True | — | False |
| user_id | uuid | False | users.id | False |
| occurred_at | timestamptz | False | — | False |
| question | text | False | — | False |
| answer | text | False | — | True |
| cited_document_ids | uuid[] | False | — | True |
| conversation_id | uuid | False | conversations.id | True |
<!-- sdlc:auto:end entities -->

<!-- sdlc:auto:start relationships -->
| Source | Target | Type |
|---|---|---|
| users | user_role_teams | one-to-many |
| role_teams | user_role_teams | one-to-many |
| users | sessions | one-to-many |
| users | documents | one-to-many |
| documents | document_role_teams | one-to-many |
| role_teams | document_role_teams | one-to-many |
| documents | document_chunks | one-to-many |
| users | conversations | one-to-many |
| conversations | messages | one-to-many |
| messages | message_citations | one-to-many |
| documents | message_citations | one-to-many |
| users | audit_logs | one-to-many |
<!-- sdlc:auto:end relationships -->

<!-- sdlc:auto:start er-diagram -->
```mermaid
erDiagram
  users {
    uuid id PK
    citext email
    text display_name
    text password_hash
    text auth_provider
    text entra_oid
    boolean is_admin
    boolean is_active
    timestamptz created_at
  }
  role_teams {
    uuid id PK
    text name
    text description
  }
  user_role_teams {
    uuid user_id PK,FK
    uuid role_team_id PK,FK
  }
  sessions {
    uuid id PK
    uuid user_id FK
    text token_hash
    timestamptz created_at
    timestamptz last_active_at
    timestamptz expires_at
    timestamptz revoked_at
  }
  documents {
    uuid id PK
    text name
    text original_filename
    text file_type
    text s3_key
    text status
    integer version
    text error_message
    uuid uploaded_by FK
    timestamptz upload_date
  }
  document_role_teams {
    uuid document_id PK,FK
    uuid role_team_id PK,FK
  }
  document_chunks {
    uuid id PK
    uuid document_id FK
    integer chunk_index
    text section
    text content
    vector_1536_ embedding
    timestamptz created_at
  }
  conversations {
    uuid id PK
    uuid user_id FK
    text title
    timestamptz created_at
  }
  messages {
    uuid id PK
    uuid conversation_id FK
    text role
    text content
    timestamptz created_at
  }
  message_citations {
    uuid id PK
    uuid message_id FK
    uuid document_id FK
    uuid chunk_id FK
    text section
  }
  audit_logs {
    uuid id PK
    uuid user_id FK
    timestamptz occurred_at
    text question
    text answer
    uuid__ cited_document_ids
    uuid conversation_id FK
  }
  users ||--o{ user_role_teams : "one-to-many"
  role_teams ||--o{ user_role_teams : "one-to-many"
  users ||--o{ sessions : "one-to-many"
  users ||--o{ documents : "one-to-many"
  documents ||--o{ document_role_teams : "one-to-many"
  role_teams ||--o{ document_role_teams : "one-to-many"
  documents ||--o{ document_chunks : "one-to-many"
  users ||--o{ conversations : "one-to-many"
  conversations ||--o{ messages : "one-to-many"
  messages ||--o{ message_citations : "one-to-many"
  documents ||--o{ message_citations : "one-to-many"
  users ||--o{ audit_logs : "one-to-many"
```
<!-- sdlc:auto:end er-diagram -->
