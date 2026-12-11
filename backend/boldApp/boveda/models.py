from django.db import models
from boldApp.core.models.mixins import UUIDPrimaryKeyModel


class Company(UUIDPrimaryKeyModel):
    name = models.CharField(max_length=140)
    normalized_name = models.CharField(max_length=420, unique=True)

    class Meta:
        ordering = ["name", "pk"]


class Credential(UUIDPrimaryKeyModel):
    class Kind(models.TextChoices):
        HOSTING = "hosting", "Hosting"
        DOMAIN = "domain", "Dominio"
        WORDPRESS = "wordpress", "WordPress"
        SHOPIFY = "shopify", "Shopify"
        WEBSITE = "website", "Sitio web"
        PLATFORM = "platform", "Plataforma"
        OTHER = "other", "Otro servicio"

    company = models.ForeignKey(Company, on_delete=models.PROTECT)
    kind = models.CharField(max_length=20, choices=Kind.choices)
    label = models.CharField(max_length=120)
    encrypted_fields = models.BinaryField()
    revision = models.PositiveIntegerField(default=1)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["company__name", "label", "pk"]


class VaultPermissions(models.Model):
    can_edit = models.BooleanField(default=False)
    can_create = models.BooleanField(default=False)

    class Meta:
        abstract = True

    def permissions(self):
        return {name: getattr(self, name) for name in ("can_edit", "can_create")}


class VaultTrust(VaultPermissions):
    employee = models.ForeignKey("boldApp_core.Employee", on_delete=models.CASCADE)
    granted_by = models.ForeignKey("boldApp_core.PositionAssignment", on_delete=models.CASCADE)
    companies = models.ManyToManyField(Company)
    all_companies = models.BooleanField(default=False)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["employee", "granted_by"], name="vault_trust_employee_approver")]


class VaultGrant(VaultPermissions):
    trust = models.ForeignKey(VaultTrust, null=True, on_delete=models.CASCADE)
    requested_companies = models.ManyToManyField(Company, related_name="+")
    requested_permissions = models.JSONField(default=dict)
    rejected = models.BooleanField(default=False)
    new_company = models.ForeignKey(Company, null=True, on_delete=models.SET_NULL, related_name="+")
    session = models.OneToOneField("boldApp_autenticacion.AuthSession", on_delete=models.CASCADE)
    assignment = models.ForeignKey("boldApp_core.PositionAssignment", on_delete=models.CASCADE)
    request_id = models.UUIDField(null=True, unique=True)
    approved_by = models.ForeignKey("boldApp_core.PositionAssignment", null=True, related_name="+", on_delete=models.CASCADE)
    digest = models.CharField(max_length=64, blank=True)
    expires_at = models.DateTimeField()
    companies = models.ManyToManyField(Company, related_name="vault_grants")
