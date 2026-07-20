from schemas.neurixa_schemas import SeverityLevel

def get_severity_enum(severity_str: str) -> SeverityLevel:
    """
    Map severity string from DB to Enum.
    """
    mapping = {
        "minor": SeverityLevel.MILD,
        "moderate": SeverityLevel.MODERATE,
        "major": SeverityLevel.SEVERE,
        "severe": SeverityLevel.SEVERE,
        "high": SeverityLevel.SEVERE,
        "contraindicated": SeverityLevel.CONTRAINDICATED
    }
    return mapping.get(severity_str.lower(), SeverityLevel.NONE)
